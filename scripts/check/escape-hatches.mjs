#!/usr/bin/env node
// Ratchet on escape hatches: ways to make a check pass without making the code right.
// Counts each pattern per file and fails if any count rises above the baseline in
// escape-hatches.baseline.json. Counts may only go down.
//
//   node scripts/check/escape-hatches.mjs            check (CI and `npm run check`)
//   node scripts/check/escape-hatches.mjs --update   rewrite the baseline; refuses to raise any count
//   node scripts/check/escape-hatches.mjs --init     write the first baseline (only when none exists)
//
// A line ending in `// allowed: <reason>` is not counted. Use it only when the hatch is
// genuinely the right call, and say why: the reason is read in review.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BASELINE = path.join(path.dirname(new URL(import.meta.url).pathname), 'escape-hatches.baseline.json');

export const PATTERNS = {
  'ts-ignore': /@ts-(ignore|nocheck)\b/,
  'ts-expect-error': /@ts-expect-error\b/,
  'any': /\bas any\b|:\s*any\s*([;,)=|\]>]|$)|<any>/,
  'double-cast': /\bas unknown as\b/,
  'eslint-disable': /eslint-disable/,
  'skipped-test': /\b(it|test|describe)\.(skip|todo)\s*\(|\btest\.skip\s*\(/,
  'focused-test': /\b(it|test|describe)\.only\s*\(/,
};

const ROOTS = /^(app|components|lib|content|db|sw|tests|scripts)\/|^auth\.ts$/;
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.ts', '*.tsx', '*.mjs', '*.js'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && ROOTS.test(f) && !f.startsWith('scripts/check/') && fs.existsSync(f));

const counts = {};
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  for (const line of lines) {
    if (/\/\/\s*allowed:\s*\S/.test(line)) continue;
    for (const [name, re] of Object.entries(PATTERNS)) {
      if (re.test(line)) {
        counts[f] ??= {};
        counts[f][name] = (counts[f][name] ?? 0) + 1;
      }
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
    'New escape hatches (type casts to any, ignored errors, skipped or focused tests):\n' +
      rises.join('\n') +
      '\n\nFix the underlying type or test instead. If a test looks wrong, stop and report it rather than skipping it.' +
      '\nIf the hatch is genuinely right, end the line with `// allowed: <reason>`.',
  );
  process.exit(1);
}
const now = total(sorted);
const was = total(baseline);
console.log(`Escape hatches: ${now} (baseline ${was}).` + (now < was ? ' Run with --update to lock in the lower count.' : ''));
