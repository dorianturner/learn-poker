#!/usr/bin/env node
// Claude Code PreToolUse hook: before an agent edits a protected file, ask the person.
// Protected files define what "correct" means (rules, architecture, contract tests), so
// an agent changing them to make something pass is the shortcut we want to catch.
// This is the fast local layer; the `owner-approved` label check in CI is the guarantee.
import path from 'node:path';
import { PROTECTED } from '../../scripts/check/protected.mjs';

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
  if (!PROTECTED.some((re) => re.test(file))) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason:
          `${file} is protected (rules, architecture or contract tests). ` +
          'If you are changing it to make a check pass, stop and report the problem instead. ' +
          'Otherwise explain why this change is needed.',
      },
    }),
  );
});
