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

const HU = `PokerStars Hand #250000000099:  Hold'em No Limit ($0.10/$0.25 USD) - 2026/12/11 20:15:03 CET [2026/12/11 14:15:03 ET]
Table 'Duel' 2-max Seat #1 is the button
Seat 1: Hero ($25.00 in chips)
Seat 2: villain ($25.00 in chips)
Hero: posts small blind $0.10
villain: posts big blind $0.25
*** HOLE CARDS ***
Dealt to Hero [7c 2d]
Hero: raises $0.38 to $0.63
villain: raises $1.87 to $2.50
Hero: folds
Uncalled bet ($1.87) returned to villain
villain collected $1.26 from pot
*** SUMMARY ***
Total pot $1.26 | Rake $0
Seat 1: Hero (button) (small blind) folded before Flop
Seat 2: villain (big blind) collected ($1.26)
`;

describe('heads-up hand histories', () => {
  it('score with the heads-up charts, not 6-max', async () => {
    const { scoreHand } = await import('@/lib/hh/score');
    const { hands } = parseFile(HU);
    expect(hands).toHaveLength(1);
    expect(hands[0].heroSeat).toBe('BTN');
    const r = await scoreHand(hands[0]);
    const [open, vs3] = r.decisions;
    expect(open.game).toBe('hu-preflop');
    expect(open.spot).toBe('hu-preflop:sb-open');
    expect(open.action).toBe('raise');
    expect(open.evLost).toBeGreaterThan(0); // 72o folds heads-up too
    expect(vs3.spot).toBe('hu-preflop:sb-vs-3bet');
    expect(vs3.action).toBe('fold');
    expect(vs3.evLost).toBeCloseTo(0, 2);
  });
});
