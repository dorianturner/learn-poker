#!/usr/bin/env node
// Pull request rules, run by CI on every PR (see .github/workflows/ci.yml).
//   1. Title starts with a type: feat, fix, refactor, test, chore, docs, perf.
//   2. At most 400 changed lines of code, unless the PR has the `large-ok` label.
//   3. Changes to protected paths need the `owner-approved` label, which only the
//      owner adds, after reading the change. Agents never add it.
//   4. A `refactor:` PR must not change the contract tests: if they need changing,
//      behaviour changed and it is not a refactor.
//
// Env: PR_TITLE, PR_LABELS (comma-separated), BASE_SHA (the PR's base commit).
// Locally: PR_TITLE="fix: x" BASE_SHA=origin/main node scripts/check/pr-rules.mjs
import { execFileSync } from 'node:child_process';
import { CONTRACT_TESTS, PROTECTED } from './protected.mjs';

const MAX_LINES = 400;
const TYPES = ['feat', 'fix', 'refactor', 'test', 'chore', 'docs', 'perf'];


// Not counted towards size: generated files, data, lockfiles and prose.
const NOT_CODE = [
  /^package-lock\.json$/,
  /\.md$/,
  /^data\//,
  /^public\//,
  /^drizzle\/meta\//,
  /^content\/solved-scenarios\.json$/,
  /^scripts\/solver\/.*\.json$/,
  /^scripts\/preflop\/sources\//,
  /\.baseline\.json$/,
];

const title = process.env.PR_TITLE ?? '';
const labels = (process.env.PR_LABELS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const base = process.env.BASE_SHA;
if (!base) {
  console.error('BASE_SHA is not set.');
  process.exit(2);
}

// --no-renames: a rename is reported as a deletion plus an addition, so the old path is matched
// against PROTECTED too (with renames on, numstat prints `dir/{old => new}`, which matches nothing).
// -z: paths are printed verbatim, NUL-terminated, so spaces, tabs and quotes can't break parsing.
const numstat = execFileSync('git', ['diff', '--numstat', '--no-renames', '-z', `${base}...HEAD`], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  .map((rec) => {
    const [a, d, ...rest] = rec.split('\t');
    return { file: rest.join('\t'), lines: (Number(a) || 0) + (Number(d) || 0) };
  });

const errors = [];

const type = title.match(/^(\w+)(\(.+\))?!?:\s+\S/)?.[1];
if (!type || !TYPES.includes(type)) {
  errors.push(`Title must start with one of ${TYPES.map((t) => `"${t}:"`).join(', ')}. Got: "${title}".`);
}

const codeLines = numstat.filter((f) => !NOT_CODE.some((re) => re.test(f.file))).reduce((n, f) => n + f.lines, 0);
if (codeLines > MAX_LINES && !labels.includes('large-ok')) {
  errors.push(
    `${codeLines} changed lines of code (limit ${MAX_LINES}). Split it into smaller PRs that each do one thing, ` +
      'or ask the owner for the `large-ok` label.',
  );
}

const touched = numstat.map((f) => f.file).filter((f) => PROTECTED.some((re) => re.test(f)));
if (touched.length && !labels.includes('owner-approved')) {
  errors.push(
    'Protected files changed. The owner must read them and add the `owner-approved` label:\n' +
      touched.map((f) => `    ${f}`).join('\n'),
  );
}

if (type === 'refactor') {
  const contracts = numstat.map((f) => f.file).filter((f) => CONTRACT_TESTS.test(f));
  if (contracts.length) {
    errors.push(`A refactor must not change contract tests (${contracts.join(', ')}). If behaviour changed, use "feat:" or "fix:".`);
  }
}

console.log(`PR: type=${type ?? 'none'}, ${codeLines} changed lines of code, protected files: ${touched.length}, labels: ${labels.join(', ') || 'none'}`);
if (errors.length) {
  console.error('\n' + errors.map((e) => `- ${e}`).join('\n'));
  process.exit(1);
}
console.log('PR rules: pass.');
