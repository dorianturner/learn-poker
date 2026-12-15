// Protected paths: files that define what "correct" means. Used by pr-rules.mjs (CI)
// and .claude/hooks/protect.mjs (local agent hook).
// Keep in sync with .github/CODEOWNERS.
export const PROTECTED = [
  /^\.github\//,
  /^\.claude\//,
  /^AGENTS\.md$/,
  /^CLAUDE\.md$/,
  /^REVIEW\.md$/,
  /^docs\/ARCHITECTURE\.md$/,
  /^docs\/decisions\//,
  /^\.dependency-cruiser\.cjs$/,
  /^scripts\/check\//,
  /^tsconfig\.json$/,
  /^package\.json$/,
  /^db\/schema\.ts$/,
  /^drizzle\//,
  /^tests\/unit\/(contracts|server-contracts)\.test\.ts$/,
];
export const CONTRACT_TESTS = /^tests\/unit\/(contracts|server-contracts)\.test\.ts$/;
