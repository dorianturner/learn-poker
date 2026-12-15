// Protected paths: files that define what "correct" means. Used by pr-rules.mjs in CI.
// The local agent hook asks only about ARCHITECTURAL, below.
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
// The subset that records architectural decisions. The local hook (.claude/hooks/protect.mjs)
// asks the owner before an agent edits these; the rest of PROTECTED is gated in CI only.
export const ARCHITECTURAL = [
  /^docs\/ARCHITECTURE\.md$/,
  /^docs\/decisions\//,
  /^\.dependency-cruiser\.cjs$/,
  /^package\.json$/,
  /^db\/schema\.ts$/,
  /^drizzle\//,
];
export const CONTRACT_TESTS = /^tests\/unit\/(contracts|server-contracts)\.test\.ts$/;
