// Behaviour of the guardrail scripts in scripts/check/, run as CI runs them: as a CLI
// against a real (temporary) git repository.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const PR_RULES = path.resolve(__dirname, '../../scripts/check/pr-rules.mjs');

const repos: string[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) fs.rmSync(r, { recursive: true, force: true });
});

function git(cwd: string, ...args: string[]) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

/** A repo with `files` committed on a base commit; returns the repo and that commit. */
function repoWith(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-rules-'));
  repos.push(dir);
  git(dir, 'init', '-q');
  git(dir, 'config', 'user.email', 'test@example.com');
  git(dir, 'config', 'user.name', 'test');
  for (const [f, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), body);
  }
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'base');
  return { dir, base: git(dir, 'rev-parse', 'HEAD').trim() };
}

function prRules(dir: string, base: string, title: string, labels = '') {
  const r = spawnSync('node', [PR_RULES], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PR_TITLE: title, PR_LABELS: labels, BASE_SHA: base },
  });
  return { code: r.status, out: r.stdout + r.stderr };
}

const contract = "it('holds', () => { expect(1).toBe(1); });\n";

describe('pr-rules', () => {
  it('treats renaming a contract test as changing a protected file', () => {
    const { dir, base } = repoWith({ 'tests/unit/contracts.test.ts': contract });
    git(dir, 'mv', 'tests/unit/contracts.test.ts', 'tests/unit/legacy.test.ts');
    git(dir, 'commit', '-qm', 'rename');

    const r = prRules(dir, base, 'fix: tidy tests');
    expect(r.code).toBe(1);
    expect(r.out).toContain('Protected files changed');
    expect(r.out).toContain('tests/unit/contracts.test.ts');
  });

  it('fails a refactor that renames a contract test, even with the owner label', () => {
    const { dir, base } = repoWith({ 'tests/unit/contracts.test.ts': contract });
    git(dir, 'mv', 'tests/unit/contracts.test.ts', 'tests/unit/legacy.test.ts');
    git(dir, 'commit', '-qm', 'rename');

    const r = prRules(dir, base, 'refactor: tidy tests', 'owner-approved');
    expect(r.code).toBe(1);
    expect(r.out).toContain('A refactor must not change contract tests');
  });

  it('reads paths with spaces and tabs verbatim', () => {
    const { dir, base } = repoWith({ 'lib/a.ts': 'x\n' });
    fs.writeFileSync(path.join(dir, 'lib/with space.ts'), 'a\nb\n');
    fs.writeFileSync(path.join(dir, 'lib/with\ttab.ts'), 'c\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'add');

    const r = prRules(dir, base, 'feat: add files');
    expect(r.code).toBe(0);
    expect(r.out).toContain('3 changed lines of code');
  });

  it('passes an ordinary change', () => {
    const { dir, base } = repoWith({ 'lib/a.ts': 'x\n' });
    fs.writeFileSync(path.join(dir, 'lib/a.ts'), 'y\n');
    git(dir, 'commit', '-qam', 'edit');

    expect(prRules(dir, base, 'fix: y').code).toBe(0);
  });
});
