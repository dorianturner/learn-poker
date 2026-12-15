#!/usr/bin/env node
// Claude Code PreToolUse hook: before an agent edits a file that records an architectural
// decision (architecture doc, decision records, module boundaries, dependencies, schema),
// ask the person. Other protected files (rules, CI, contract tests) are not asked about
// locally: the `owner-approved` label check in CI gates them.
import path from 'node:path';
import { ARCHITECTURAL } from '../../scripts/check/protected.mjs';

let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let file;
  try {
    const data = JSON.parse(input);
    file = data.tool_input?.file_path ?? data.tool_input?.notebook_path;
    if (!file) return;
    const root = process.env.CLAUDE_PROJECT_DIR ?? data.cwd ?? process.cwd();
    file = path.relative(root, path.resolve(root, file)).split(path.sep).join('/');
  } catch {
    return;
  }
  if (!ARCHITECTURAL.some((re) => re.test(file))) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason:
          `${file} records an architectural decision. ` +
          'If you are changing it to make a check pass, stop and report the problem instead. ' +
          'Otherwise explain why this change is needed.',
      },
    }),
  );
});
