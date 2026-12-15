#!/usr/bin/env node
// Ratchet on escape hatches: ways to make a check pass without making the code right.
// Counts each pattern per file and fails if any count rises above the baseline in
// escape-hatches.baseline.json. Counts may only go down.
//
//   node scripts/check/escape-hatches.mjs            check (CI and `npm run check`)
//   node scripts/check/escape-hatches.mjs --update   rewrite the baseline; refuses to raise any count
//   node scripts/check/escape-hatches.mjs --init     write the first baseline (only when none exists)
//   node scripts/check/escape-hatches.mjs --add-category <name>
//                                                    baseline a category new to PATTERNS at today's counts;
//                                                    refuses if the baseline already has it
//
// A line ending in `// allowed: <reason>` is not counted. Use it only when the hatch is
// genuinely the right call, and say why: the reason is read in review.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MULTILINE, PATTERNS, SKIP } from './hatch-patterns.mjs';

const BASELINE = path.join(path.dirname(new URL(import.meta.url).pathname), 'escape-hatches.baseline.json');

const ROOTS = /^(app|components|lib|content|db|sw|tests|scripts)\/|^auth\.ts$/;
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.ts', '*.tsx', '*.mjs', '*.js'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && ROOTS.test(f) && !f.startsWith('scripts/check/') && fs.existsSync(f));

const counts = {};
const add = (f, name) => {
  counts[f] ??= {};
  counts[f][name] = (counts[f][name] ?? 0) + 1;
};
const ALLOWED = /\/\/\s*allowed:\s*\S/;
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  for (const line of text.split('\n')) {
    if (ALLOWED.test(line)) continue;
    for (const [name, re] of Object.entries(PATTERNS)) {
      if (!SKIP[name]?.test(f) && re.test(line)) add(f, name);
    }
  }
  for (const [name, re] of Object.entries(MULTILINE)) {
    for (const m of text.matchAll(re)) {
      const lineEnd = text.indexOf('\n', m.index + m[0].length);
      const lastLine = text.slice(text.lastIndexOf('\n', m.index + m[0].length - 1) + 1, lineEnd === -1 ? undefined : lineEnd);
      if (!ALLOWED.test(m[0]) && !ALLOWED.test(lastLine)) add(f, name);
    }
  }
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
const rises = [];
for (const [f, byName] of Object.entries(counts)) {
  for (const [name, n] of Object.entries(byName)) {
    const was = baseline[f]?.[name] ?? 0;
    if (n > was) rises.push(`  ${f}: ${name} ${was} -> ${n}`);
  }
}

const sorted = Object.fromEntries(
  Object.keys(counts).sort().map((f) => [f, Object.fromEntries(Object.entries(counts[f]).sort())]),
);
const total = (o) => Object.values(o).reduce((a, b) => a + Object.values(b).reduce((x, y) => x + y, 0), 0);

if (process.argv.includes('--init')) {
  if (fs.existsSync(BASELINE)) {
    console.error('A baseline already exists. Use --update, which can only lower counts.');
    process.exit(1);
  }
  fs.writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`Baseline created: ${total(sorted)} escape hatches.`);
  process.exit(0);
}

const addAt = process.argv.indexOf('--add-category');
if (addAt !== -1) {
  const name = process.argv[addAt + 1];
  if (!(name in PATTERNS) && !(name in MULTILINE)) {
    console.error(`Unknown category "${name}". Add it to PATTERNS or MULTILINE first.`);
    process.exit(1);
  }
  if (Object.values(baseline).some((byName) => name in byName)) {
    console.error(`The baseline already has "${name}". Its counts can only go down: use --update.`);
    process.exit(1);
  }
  let n = 0;
  for (const [f, byName] of Object.entries(counts)) {
    if (!byName[name]) continue;
    baseline[f] = Object.fromEntries(Object.entries({ ...baseline[f], [name]: byName[name] }).sort());
    n += byName[name];
  }
  const out = Object.fromEntries(Object.keys(baseline).sort().map((f) => [f, baseline[f]]));
  fs.writeFileSync(BASELINE, JSON.stringify(out, null, 2) + '\n');
  console.log(`Baseline: added "${name}" at ${n}.`);
  process.exit(0);
}

if (process.argv.includes('--update')) {
  if (rises.length) {
    console.error('Refusing to raise the baseline. Remove these instead (or mark a justified one `// allowed: <reason>`):\n' + rises.join('\n'));
    process.exit(1);
  }
  fs.writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`Baseline updated: ${total(baseline)} -> ${total(sorted)} escape hatches.`);
  process.exit(0);
}

if (rises.length) {
  console.error(
    'New escape hatches (type casts to any, non-null assertions, swallowed errors, skipped or focused tests):\n' +
      rises.join('\n') +
      '\n\nFix the underlying type or test instead. If a test looks wrong, stop and report it rather than skipping it.' +
      '\nIf the hatch is genuinely right, end the line with `// allowed: <reason>`.',
  );
  process.exit(1);
}
const now = total(sorted);
const was = total(baseline);
console.log(`Escape hatches: ${now} (baseline ${was}).` + (now < was ? ' Run with --update to lock in the lower count.' : ''));
