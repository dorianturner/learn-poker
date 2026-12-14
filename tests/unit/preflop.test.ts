import { describe, expect, it } from 'vitest';
import { CHARTS, strategyFor } from '@/lib/poker/preflop';
import { ALL_CLASSES, parseRange, rangePercent, combosOf, classOf } from '@/lib/poker/range';

describe('range parsing', () => {
  it('expands + and - notation', () => {
    expect(Object.keys(parseRange('22+'))).toHaveLength(13);
    expect(Object.keys(parseRange('A2s+'))).toHaveLength(12);
    expect(Object.keys(parseRange('K9s+'))).toEqual(['K9s', 'KTs', 'KJs', 'KQs']);
    expect(Object.keys(parseRange('A5s-A2s'))).toEqual(['A2s', 'A3s', 'A4s', 'A5s']);
    expect(parseRange('KK:0.5').KK).toBe(0.5);
  });
  it('counts combos', () => {
    expect(combosOf('AA')).toHaveLength(6);
    expect(combosOf('AKs')).toHaveLength(4);
    expect(combosOf('AKo')).toHaveLength(12);
    for (const [a, b] of combosOf('T9o')) expect(classOf(a, b)).toBe('T9o');
    expect(ALL_CLASSES).toHaveLength(169);
  });
});

describe('preflop charts', () => {
  it('every class sums to at most 1 in every chart', () => {
    for (const c of CHARTS) {
      for (const hc of ALL_CLASSES) {
        const s = strategyFor(c, hc);
        const total = Object.values(s).reduce((a, b) => a + b, 0);
        expect(total, `${c.id} ${hc}`).toBeCloseTo(1, 6);
        expect(s.fold, `${c.id} ${hc} over 1`).toBeGreaterThanOrEqual(0);
        const nonFold = total - s.fold;
        expect(nonFold, `${c.id} ${hc}`).toBeLessThanOrEqual(1.0000001);
      }
    }
  });
  it('opening ranges widen from UTG to BTN', () => {
    const pct = (id: string) => rangePercent(CHARTS.find((c) => c.id === id)!.actions.raise);
    const [u, h, c, b] = ['rfi-utg', 'rfi-hj', 'rfi-co', 'rfi-btn'].map(pct);
    expect(u).toBeLessThan(h);
    expect(h).toBeLessThan(c);
    expect(c).toBeLessThan(b);
    expect(u).toBeGreaterThan(0.13);
    expect(b).toBeLessThan(0.5);
  });
});
