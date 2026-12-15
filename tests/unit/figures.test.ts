// Notes and tips take their numbers from the data ({{...}} figures). These tests
// make sure every figure resolves, and pin the claims the prose makes around them,
// so a change in the charts or solves that breaks a sentence fails here.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allNoteIds, loadNote } from '@/lib/notes';
import { compactRange, fillFigures, figure, play } from '@/lib/content/figures';
import { SEAT_IDEAS } from '@/content/preflop-seats';
import { actionShares, chartReach, SITUATIONS } from '@/lib/poker/situations';
import { chartById } from '@/lib/poker/preflop';
import { SPOTS } from '@/content/spots';

const share = (c: string, a: string) => actionShares(c, chartReach(c))[a] ?? 0;

describe('figures', () => {
  it('every note renders with all its figures filled', () => {
    for (const id of allNoteIds()) {
      const n = loadNote(id);
      for (const s of n.sections) expect(s.html, id).not.toMatch(/\{\{|NaN|undefined/);
    }
  });
  it('every seat tip fills', () => {
    for (const v of Object.values(SEAT_IDEAS)) for (const p of v.points) expect(fillFigures(p)).not.toMatch(/\{\{|NaN|undefined/);
  });
  it('unknown figures fail loudly', () => {
    expect(() => figure('nonsense x')).toThrow();
    expect(() => figure('play ZZz rfi-utg')).toThrow();
  });
  it('writes ranges the usual way', () => {
    expect(compactRange(new Set(['AA', 'KK', 'QQ', 'AKs', 'AQs', 'K9s', 'KTs', 'KJs', 'KQs', 'A8o', 'A7o', '44']))).toBe('QQ+, 44, AQs+, K9s+, A8o–A7o');
  });
});

describe('claims the prose makes', () => {
  it('6-max preflop', () => {
    // opening-ranges-by-position: UTG folds K7s, HJ opens it; the button opens any ace
    expect(play('K7s', 'rfi-utg')).toBe('fold');
    expect(play('K7s', 'rfi-hj')).toBe('raise');
    expect(play('A4o', 'rfi-btn')).toBe('raise');
    // big-blind-defence: K6o defends against the button, folds against UTG
    expect(play('K6o', 'bb-vs-btn')).not.toBe('fold');
    expect(play('K6o', 'bb-vs-utg')).toBe('fold');
    // 3-betting: the cutoff folds KTo to the button's 3-bet
    expect(play('KTo', 'co-vs-btn-3bet')).toBe('fold');
    // blind-vs-blind: the big blind defends most against the small blind; J7o folds against UTG
    const def = (o: string) => 1 - share(`bb-vs-${o}`, 'fold');
    for (const o of ['utg', 'hj', 'co', 'btn']) expect(def('sb')).toBeGreaterThan(def(o));
    expect(play('J7o', 'bb-vs-utg')).toBe('fold');
    // seat tips: the small blind never limps or flat-calls; the button is the one non-blind seat that calls opens
    expect(Object.keys(chartById('rfi-sb').actions)).not.toContain('limp');
    for (const c of ['hj-vs-utg', 'co-vs-utg', 'co-vs-hj', 'sb-vs-utg', 'sb-vs-btn']) expect(share(c, 'call'), c).toBe(0);
    expect(share('btn-vs-co', 'call')).toBeGreaterThan(0);
    // 3-bets widen the later the opener
    expect(share('btn-vs-co', '3bet')).toBeGreaterThan(share('btn-vs-utg', '3bet'));
  });
  it('heads-up', () => {
    // heads-up-basics: J4o folds on a 6-max button but is played heads-up; Q5o defends
    expect(play('J4o', 'rfi-btn')).toBe('fold');
    expect(play('J4o', 'hu-sb-open')).not.toBe('fold');
    expect(play('Q5o', 'hu-bb-vs-open')).not.toBe('fold');
    // the button shoves over a 3-bet rather than making a small 4-bet
    expect(share('hu-sb-vs-3bet', 'allin')).toBeGreaterThan(share('hu-sb-vs-3bet', '4bet'));
  });
  it('the heads-up drill spots match the decisions the solve reaches', () => {
    const fromSolve = SITUATIONS.filter((s) => s.table === 'hu').map((s) => `hu-preflop:${s.id.slice(3)}`).sort();
    expect(SPOTS.filter((s) => s.game === 'hu-preflop').map((s) => s.id).sort()).toEqual(fromSolve);
  });
});

describe('postflop solves', () => {
  it('job settings follow the preflop charts', () => {
    const jobs = JSON.parse(fs.readFileSync('scripts/solver/jobs.json', 'utf8')) as { scenario: string; pot: number; stack: number; chips_per_bb: number }[];
    const first = (sc: string) => jobs.find((j) => j.scenario === sc)!;
    const open = (seat: string) => Number(/([0-9.]+)bb/.exec(chartById(`rfi-${seat}`).labels!.raise)![1]);
    for (const seat of ['utg', 'hj', 'co', 'btn']) {
      const j = first(`${seat}-bb-srp`);
      expect(j.pot / j.chips_per_bb, seat).toBeCloseTo(2 * open(seat) + 0.5, 5);
      expect(j.stack / j.chips_per_bb, seat).toBeCloseTo(100 - open(seat), 5);
    }
  });
});

describe('postflop stories read the solve', () => {
  it('preflop sizes and earlier bets come from the scenario', async () => {
    const zlib = await import('node:zlib');
    const { lineBets, preflopSizes } = await import('@/lib/games/postflop');
    const m = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/solutions/manifest.json.gz')).toString('utf8'));
    const sc = m.scenarios['btn-bb-srp'];
    expect(preflopSizes(sc)[0]).toBe(sc.pot_bb / 2 - 0.25);
    expect(preflopSizes(m.scenarios['btn-co-3bp'])).toHaveLength(2);
    const n = { line: 'x-b0-c-Td-x-b1-c-4h-x' } as never;
    const flop = sc.sizes.flop_ip.split(',')[0].trim(), turn = sc.sizes.turn_ip.split(',')[1].trim();
    expect(lineBets(n, sc)).toEqual([flop, turn]);
  });
});

describe('rules of thumb', () => {
  it('every spot of every game has a card, with its figures filled', async () => {
    const { heuristicFor } = await import('@/content/heuristics');
    for (const sp of SPOTS) {
      const h = heuristicFor(sp.id);
      expect(h, sp.id).not.toBeNull();
      expect(`${h!.rule} ${h!.why}`, sp.id).not.toMatch(/\{\{|NaN|undefined/);
    }
  });
  it('preflop situations pick the card for their seat and spot', async () => {
    const { heuristicFor } = await import('@/content/heuristics');
    expect(heuristicFor('seat-bb:vs-open', { seat: 'BB', group: 'vs-open', villain: 'BTN' })!.title).toMatch(/button/);
    expect(heuristicFor('hu-bb:vs-3bet', { chart: 'hu-bb-vs-limp-3bet', group: 'vs-3bet' })!.title).toMatch(/limp-raise/);
    expect(heuristicFor('seat-btn:vs-3bet', { heroIP: true, group: 'vs-3bet' })!.title).toMatch(/in position/);
  });
});
