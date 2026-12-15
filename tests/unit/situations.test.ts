import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITUATIONS, SEAT_KEYS, situationsFor, reachOf, lineRange, foldThrough } from '@/lib/poker/situations';
import { chartById } from '@/lib/poker/preflop';
import { explain, equityVs, describeHand, type PreflopData } from '@/lib/explain/preflop';
import { ALL_CLASSES } from '@/lib/poker/range';
import { SEAT_GAME_GROUPS } from '@/content/spots';
import { GAMES, STAGES, gateGames } from '@/content/curriculum';
import { LOADERS, hasLoader } from '@/components/game/registry';
import { seatGameId } from '@/content/preflop-seats';

const read = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const b = read('data/preflop/hu-ev.json'), e = read('data/preflop/equity.json');
const data: PreflopData = { ev: b.ev, eq: e.eq, pairs: e.pairs };

describe('situations', () => {
  it('every situation has a chart; heads-up ones have an EV for each action', () => {
    expect(SITUATIONS.filter((s) => s.table === '6max')).toHaveLength(78);
    for (const s of SITUATIONS) {
      expect(() => chartById(s.id), s.id).not.toThrow();
      if (s.table === 'hu') for (const act of s.actions) expect(data.ev[s.id]?.[act], `${s.id} ${act}`).toHaveLength(169);
      for (const r of Object.values(s.replies)) expect(() => chartById(r.chart), s.id).not.toThrow();
      for (const act of s.actions) if (act !== 'fold' && act !== 'check' && act !== 'limp') expect(s.sizes[act], `${s.id} ${act}`).toBeTruthy();
    }
  });
  it('6-max stories and sizes read right', () => {
    const s = SITUATIONS.find((x) => x.id === 'utg-vs-co-3bet')!;
    expect(s.line).toBe('You open to 2bb from UTG, the cutoff 3-bets to 6bb.');
    expect(s.toCall).toBe(4);
    expect(SITUATIONS.find((x) => x.id === 'bb-vs-btn')!.line).toBe('The button opens to 2.5bb. You are in the big blind.');
    expect(SITUATIONS.find((x) => x.id === 'rfi-utg')!.actions).toEqual(['fold', 'limp', 'raise', 'allin']);
    expect(SITUATIONS.find((x) => x.id === 'sb-vs-btn')!.sizes).toEqual({ call: 'Call 2bb', '3bet': '3-bet 11.5bb', allin: 'All-in 100bb' });
    // every option is offered, even the ones the chart never takes
    for (const s of SITUATIONS.filter((x) => x.table === '6max')) expect(s.actions[0], s.id).toBe('fold');
  });
  it('the price adds up: pot plus the call is the pot after a call', () => {
    for (const s of SITUATIONS) if (s.toCall > 0) expect(s.pot + s.toCall, s.id).toBeCloseTo(s.potIfCall, 5);
  });
  it('every seat has decisions, and the reaching range is not empty', () => {
    for (const k of SEAT_KEYS) expect(situationsFor(k).length, k).toBeGreaterThan(0);
    for (const s of SITUATIONS) {
      const r = reachOf(s);
      expect(ALL_CLASSES.some((h) => (r[h] ?? 0) > 0.05), s.id).toBe(true);
      if (s.villainRange.length) expect(ALL_CLASSES.some((h) => (lineRange(s.villainRange)[h] ?? 0) > 0.05), s.id).toBe(true);
    }
  });
  it('fold-through to an open is a probability', () => {
    for (const s of SITUATIONS.filter((x) => x.group === 'open')) {
      const p = foldThrough(s);
      expect(p, s.id).toBeGreaterThan(0.05);
      expect(p, s.id).toBeLessThan(0.95);
    }
  });
  it('seat game spots match the decisions each seat faces', () => {
    for (const k of SEAT_KEYS) {
      const groups = [...new Set(situationsFor(k).map((s) => s.group))];
      expect(SEAT_GAME_GROUPS[seatGameId(k)][1].sort(), k).toEqual(groups.sort());
    }
  });
});

describe('preflop explanations', () => {
  it('equity table is oriented row vs column', () => {
    expect(equityVs(data, 'AA', { KK: 1 })).toBeGreaterThan(0.8);
    expect(equityVs(data, 'KK', { AA: 1 })).toBeLessThan(0.2);
  });
  it('explains every action of every situation, and picks the best play', () => {
    for (const s of SITUATIONS) {
      const r = reachOf(s);
      const hands = ALL_CLASSES.filter((h) => (r[h] ?? 0) > 0.2).filter((_, i) => i % 9 === 0);
      for (const hc of hands) {
        const w = explain(data, s, hc);
        for (const act of s.actions) expect(w.perAction[act].length, `${s.id} ${hc} ${act}`).toBeGreaterThan(20);
        for (const act of s.actions) {
          if (w.evs) expect(w.evs[w.best]).toBeGreaterThanOrEqual(w.evs[act]);
          else expect(w.freqs[w.best] ?? 0).toBeGreaterThanOrEqual(w.freqs[act] ?? 0);
        }
        expect(w.family).toMatch(/here: /);
        expect(w.range).not.toMatch(/NaN|undefined/);
        expect(Object.values(w.perAction).join(' ')).not.toMatch(/NaN|undefined/);
      }
    }
  }, 60_000);
  it('describes every hand class', () => {
    for (const h of ALL_CLASSES) expect(describeHand(h).startsWith(h)).toBe(true);
  });
});

describe('curriculum wiring', () => {
  it('every stage game has a loader', () => {
    for (const g of GAMES) if (g.stage > 0) expect(hasLoader(g.id) && LOADERS[g.id], g.id).toBeTypeOf('function');
  });
  it('drills stay out of the gate', () => {
    const s2 = STAGES.find((s) => s.n === 2)!;
    expect(s2.games).toContain('seat-btn');
    expect(gateGames(s2)).toEqual(['open-or-fold', 'defend-or-fold', '3bet-ladder']);
  });
});
