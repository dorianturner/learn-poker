#!/usr/bin/env node
// Keeps the living docs honest: every repo path written in backticks in these files
// must exist. A doc that names a moved or deleted file fails the check, so the doc is
// fixed in the same PR that moved the file.
import fs from 'node:fs';

const DOCS = ['AGENTS.md', 'docs/ARCHITECTURE.md', 'REVIEW.md'];
const TOP = /^(app|components|lib|content|data|db|drizzle|scripts|sw|tests|docs|public|styles|\.github)\/|^[\w .-]+\.(ts|tsx|mjs|cjs|json|md)$/;

const missing = [];
for (const doc of DOCS) {
  if (!fs.existsSync(doc)) continue;
  const text = fs.readFileSync(doc, 'utf8');
  for (const [, raw] of text.matchAll(/`([^`\n]+)`/g)) {
    const p = raw.replace(/[),.:;]+$/, '');
    if (!TOP.test(p) || /[*[\]{}<>]/.test(p) || p.startsWith('node_modules/')) continue;
    if (!fs.existsSync(p)) missing.push(`  ${doc}: \`${p}\``);
  }
}
if (missing.length) {
  console.error('Docs name paths that do not exist. Update the doc in this PR:\n' + [...new Set(missing)].join('\n'));
  process.exit(1);
}
console.log('Doc paths: all exist.');
