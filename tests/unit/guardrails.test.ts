// Behaviour of the guardrail scripts in scripts/check/, run as CI runs them: as a CLI
// against a real (temporary) git repository. The GitHub API is the one mocked edge: a local
// HTTP server that serves a PR timeline.
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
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

type Env = Record<string, string | undefined>;

function prRules(dir: string, base: string, title: string, labels = '', env: Env = {}) {
  // CI is cleared so a local run (labels on trust) is the default, even when the suite runs in CI.
  const full = { ...process.env, CI: '', PR_TITLE: title, PR_LABELS: labels, BASE_SHA: base, ...env };
  return new Promise<{ code: number | null; out: string }>((resolve) => {
    execFile('node', [PR_RULES], { cwd: dir, encoding: 'utf8', env: full }, (err, stdout, stderr) => {
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: stdout + stderr });
    });
  });
}

/** Serves `labeled` events (label, actor) as PR 7's timeline; returns the env CI would set. */
async function github(labeled: [string, string][]): Promise<{ env: Env; close: () => void }> {
  const server = http.createServer((req, res) => {
    const ok = req.url?.startsWith('/repos/o/r/issues/7/timeline') && req.headers.authorization === 'Bearer t';
    res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' });
    const events = labeled.map(([name, login]) => ({ event: 'labeled', label: { name }, actor: { login } }));
    res.end(JSON.stringify(ok ? events : { message: 'Not Found' }));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as AddressInfo;
  return {
    env: {
      CI: 'true', PR_NUMBER: '7', EVENT_ACTION: 'labeled', OWNER: 'owner', GITHUB_TOKEN: 't',
      GITHUB_REPOSITORY: 'o/r', GITHUB_API_URL: `http://127.0.0.1:${port}`,
    },
    close: () => server.close(),
  };
}

/** A repo whose PR changes an architectural file. */
function schemaChange() {
  const r = repoWith({ 'db/schema.ts': 'export {};\n' });
  fs.writeFileSync(path.join(r.dir, 'db/schema.ts'), 'export const x = 1;\n');
  git(r.dir, 'commit', '-qam', 'schema');
  return r;
}

const contract = "it('holds', () => { expect(1).toBe(1); });\n";

describe('pr-rules', () => {
  it('treats renaming an architectural file as changing it', async () => {
    const { dir, base } = repoWith({ 'db/schema.ts': 'export {};\n' });
    git(dir, 'mv', 'db/schema.ts', 'db/tables.ts');
    git(dir, 'commit', '-qm', 'rename');

    const r = await prRules(dir, base, 'fix: tidy db');
    expect(r.code).toBe(1);
    expect(r.out).toContain('Architectural files changed');
    expect(r.out).toContain('db/schema.ts');
  });

  it('does not need the owner for protected files that are not architectural', async () => {
    const { dir, base } = repoWith({ 'REVIEW.md': 'rules\n', 'scripts/check/x.mjs': 'a\n' });
    fs.writeFileSync(path.join(dir, 'REVIEW.md'), 'rules, edited\n');
    fs.writeFileSync(path.join(dir, 'scripts/check/x.mjs'), 'b\n');
    git(dir, 'commit', '-qam', 'edit');

    expect((await prRules(dir, base, 'docs: tweak rules')).code).toBe(0);
  });

  it('accepts the owner label when the owner added it', async () => {
    const { dir, base } = schemaChange();
    const gh = await github([['owner-approved', 'owner']]);
    try {
      const r = await prRules(dir, base, 'feat: schema', 'owner-approved', gh.env);
      expect(r.code, r.out).toBe(0);
    } finally {
      gh.close();
    }
  });

  it('rejects the owner label when someone else added it last', async () => {
    const { dir, base } = schemaChange();
    const gh = await github([['owner-approved', 'owner'], ['owner-approved', 'author-bot[bot]']]);
    try {
      const r = await prRules(dir, base, 'feat: schema', 'owner-approved', gh.env);
      expect(r.code).toBe(1);
      expect(r.out).toContain('added by author-bot[bot], not the owner');
    } finally {
      gh.close();
    }
  });

  it('ignores the owner label on a run triggered by a push', async () => {
    const { dir, base } = schemaChange();
    const gh = await github([['owner-approved', 'owner']]);
    try {
      const r = await prRules(dir, base, 'feat: schema', 'owner-approved', { ...gh.env, EVENT_ACTION: 'synchronize' });
      expect(r.code).toBe(1);
      expect(r.out).toContain('Architectural files changed');
    } finally {
      gh.close();
    }
  });

  it('refuses to take labels on trust in CI', async () => {
    const { dir, base } = schemaChange();
    const r = await prRules(dir, base, 'feat: schema', 'owner-approved', { CI: 'true' });
    expect(r.code).toBe(2);
    expect(r.out).toContain('PR_NUMBER is not set');
  });

  it('fails a refactor that renames a contract test, even with the owner label', async () => {
    const { dir, base } = repoWith({ 'tests/unit/contracts.test.ts': contract });
    git(dir, 'mv', 'tests/unit/contracts.test.ts', 'tests/unit/legacy.test.ts');
    git(dir, 'commit', '-qm', 'rename');

    const r = await prRules(dir, base, 'refactor: tidy tests', 'owner-approved');
    expect(r.code).toBe(1);
    expect(r.out).toContain('A refactor must not change contract tests');
  });

  it('reads paths with spaces and tabs verbatim', async () => {
    const { dir, base } = repoWith({ 'lib/a.ts': 'x\n' });
    fs.writeFileSync(path.join(dir, 'lib/with space.ts'), 'a\nb\n');
    fs.writeFileSync(path.join(dir, 'lib/with\ttab.ts'), 'c\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'add');

    const r = await prRules(dir, base, 'feat: add files');
    expect(r.code).toBe(0);
    expect(r.out).toContain('3 changed lines of code');
  });

  it('passes an ordinary change', async () => {
    const { dir, base } = repoWith({ 'lib/a.ts': 'x\n' });
    fs.writeFileSync(path.join(dir, 'lib/a.ts'), 'y\n');
    git(dir, 'commit', '-qam', 'edit');

    expect((await prRules(dir, base, 'fix: y')).code).toBe(0);
  });
});
