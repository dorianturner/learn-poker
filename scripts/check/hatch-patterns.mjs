// Patterns counted by escape-hatches.mjs. Kept apart so tests can import them without running
// the check.
// Matched line by line. `non-null` is not counted under tests/, where `x!.y` on a value the
// test just built is idiomatic.
export const PATTERNS = {
  'ts-ignore': /@ts-(ignore|nocheck)\b/,
  'ts-expect-error': /@ts-expect-error\b/,
  'any': /\bas any\b|:\s*any\s*([;,)=|\]>]|$)|<any>|\bany\[\]|[<,]\s*any\s*[,>]/,
  'double-cast': /\bas unknown as\b/,
  'eslint-disable': /eslint-disable/,
  'skipped-test': /\b(it|test|describe|suite)(\.\w+)*\.(skip|todo)\b|\bx(it|test|describe)\s*\(/,
  'conditional-skip': /\b(it|test|describe|suite)(\.\w+)*\.(skipIf|runIf|fails)\b/,
  'focused-test': /\b(it|test|describe|suite)(\.\w+)*\.only\b/,
  'non-null': /[\w)\]]!(?=[.[)])/,
};
// Matched across lines: an empty catch block (comments only counts as empty), or a promise
// .catch whose handler does nothing.
export const MULTILINE = {
  'swallowed-catch': /\bcatch\s*(\([^)]*\))?\s*\{(\s|\/\/[^\n]*)*\}|\.catch\(\s*(\(\s*\w*\s*\)|\w+)\s*=>\s*(\{\s*\}|undefined|null)\s*\)/g,
};
export const SKIP = { 'non-null': /^tests\// };
