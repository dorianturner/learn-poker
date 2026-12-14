import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { parseFile, positionsFor } from '@/lib/hh/parse';

const text = fs.readFileSync('tests/fixtures/stars.txt', 'utf8');

describe('hand history parser', () => {
  it('parses PokerStars hands', () => {
    const { hands, skipped } = parseFile(text);
    expect(skipped).toBe(0);
    expect(hands).toHaveLength(2);
    const [a, b] = hands;
    expect(a.hero).toBe('Hero');
    expect(a.heroSeat).toBe('BTN');
    expect(a.heroCards).toEqual(['Ks', 'Qs']);
    expect(a.board).toEqual(['Kd', '8s', '3h', '2c']);
    const heroFlop = a.actions.find((x) => x.street === 'flop' && x.player === 'Hero')!;
    expect(heroFlop.kind).toBe('bet');
    expect(heroFlop.amount).toBeCloseTo(1.8, 5);
    // won 2.18 - invested (0.63 + 0.45) = 1.10 dollars = 4.4bb
    expect(a.heroNetBb).toBeCloseTo(4.4, 2);
    expect(b.heroSeat).toBe('BB');
    expect(b.heroNetBb).toBeCloseTo(-1, 5);
  });
  it('assigns positions for short tables', () => {
    expect(positionsFor(6)).toEqual(['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO']);
    expect(positionsFor(4)).toEqual(['BTN', 'SB', 'BB', 'CO']);
  });
});
