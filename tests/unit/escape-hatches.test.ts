// What the escape-hatch ratchet counts: one line that must match and one that must not,
// for every category.
import { describe, expect, it } from 'vitest';
import { MULTILINE, PATTERNS, SKIP } from '../../scripts/check/hatch-patterns.mjs';

const CASES: Record<string, { hits: string[]; misses: string[] }> = {
  'ts-ignore': { hits: ['// @ts-ignore', '// @ts-nocheck'], misses: ['// @ts-check'] }, // allowed: sample text for the hatch patterns
  'ts-expect-error': { hits: ['// @ts-expect-error'], misses: ['// expect an error'] }, // allowed: sample text for the hatch patterns
  any: {
    hits: ['x as any', 'let a: any;', 'f(a: any) {', 'const r: any[] = []', 'Array<any>', 'Record<string, any>', 'Promise<any>', 'Map<any, string>'], // allowed: sample text for the hatch patterns
    misses: ['const anyway = 1', 'if (rows.some((r) => r.any)) {', 'says "pick any card"'], // allowed: sample text for the hatch patterns
  },
  'double-cast': { hits: ['x as unknown as Y'], misses: ['x as unknown'] }, // allowed: sample text for the hatch patterns
  'eslint-disable': { hits: ['// eslint-disable-next-line'], misses: ['// eslint rule'] }, // allowed: sample text for the hatch patterns
  'skipped-test': {
    hits: ["it.skip('x', f)", "test.todo('x')", "describe.concurrent.skip('x', f)", "it.skip.each([1])('x', f)", "xit('x', f)", "xdescribe('x', f)"], // allowed: sample text for the hatch patterns
    misses: ["it('skips empty rows', f)", 'skipList.push(x)'], // allowed: sample text for the hatch patterns
  },
  'conditional-skip': {
    hits: ["it.skipIf(!ok)('x', f)", "describe.runIf(ok)('x', f)", "test.fails('x', f)"], // allowed: sample text for the hatch patterns
    misses: ["it('fails on bad input', f)"], // allowed: sample text for the hatch patterns
  },
  'focused-test': { hits: ["it.only('x', f)", "describe.concurrent.only('x', f)"], misses: ['onlyOnce()'] }, // allowed: sample text for the hatch patterns
  'non-null': {
    hits: ['a!.b', 'rows[0]!.id', 'f()!.x', 'm.get(k)![0]', 'g(x!)'], // allowed: sample text for the hatch patterns
    misses: ['a != b', 'if (!x) return', 'a !== b'], // allowed: sample text for the hatch patterns
  },
};

const MULTI_CASES: Record<string, { hits: string[]; misses: string[] }> = {
  'swallowed-catch': {
    hits: ['try { f() } catch {}', 'try { f() } catch (e) {\n  // ignore\n}', 'p.catch(() => {})', 'p.catch(() => null)', 'p.catch((e) => undefined)'], // allowed: sample text for the hatch patterns
    misses: ['try { f() } catch (e) { log(e) }', 'p.catch((e) => report(e))', 'p.catch(() => fallback)'], // allowed: sample text for the hatch patterns
  },
};

describe('escape-hatch patterns', () => {
  it('has a case for every category', () => {
    expect(Object.keys(CASES).sort()).toEqual(Object.keys(PATTERNS).sort());
    expect(Object.keys(MULTI_CASES).sort()).toEqual(Object.keys(MULTILINE).sort());
  });

  for (const [name, { hits, misses }] of Object.entries(CASES)) {
    it(name, () => {
      for (const line of hits) expect(PATTERNS[name].test(line), line).toBe(true);
      for (const line of misses) expect(PATTERNS[name].test(line), line).toBe(false);
    });
  }

  for (const [name, { hits, misses }] of Object.entries(MULTI_CASES)) {
    it(name, () => {
      const count = (text: string) => [...text.matchAll(MULTILINE[name])].length;
      for (const text of hits) expect(count(text), text).toBe(1);
      for (const text of misses) expect(count(text), text).toBe(0);
    });
  }

  it('does not count non-null assertions in tests', () => {
    expect(SKIP['non-null']?.test('tests/unit/x.test.ts')).toBe(true);
    expect(SKIP['non-null']?.test('lib/x.ts')).toBe(false);
  });
});
