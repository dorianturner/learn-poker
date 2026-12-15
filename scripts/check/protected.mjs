// Protected paths: files that define what "correct" means. Agents must not change them to make
// a check pass; the AI reviewers hold changes to them to a stricter bar.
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
// The subset that records architectural decisions: the only paths that need the owner.
// pr-rules.mjs requires the `owner-approved` label for them, and the local hook
// (.claude/hooks/protect.mjs) asks before an agent edits them. Keep in sync with .github/CODEOWNERS.
export const ARCHITECTURAL = [
  /^docs\/ARCHITECTURE\.md$/,
  /^docs\/decisions\//,
  /^\.dependency-cruiser\.cjs$/,
  /^package\.json$/,
  /^db\/schema\.ts$/,
  /^drizzle\//,
];
export const CONTRACT_TESTS = /^tests\/unit\/(contracts|server-contracts)\.test\.ts$/;
