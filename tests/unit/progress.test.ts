import { describe, expect, it } from 'vitest';
import { computeGates, computeSpotStates, DAY, dueSpots, stageStatuses, currentStage, standing, WINDOW } from '@/lib/progress/derive';
import { gameById } from '@/content/curriculum';
import type { Decision, Round } from '@/lib/progress/types';

const t0 = new Date(2026, 11, 1, 12).getTime();
let n = 0;
const dec = (over: Partial<Decision>): Decision => ({
  id: `d${n++}`, roundId: 'r', game: 'btn-vs-bb-flop', spot: 'btn-vs-bb-flop:high-dry', hand: '', action: '', evLost: 0, correct: null, ms: 1000, mode: 'path', at: t0, ...over,
});
const round = (game: string, over: Partial<Round>): Round => ({ id: `r${n++}`, game, mode: 'path', score: null, grade: null, evLost: null, n: 10, at: t0, ...over });

describe('spaced repetition', () => {
  it('pushes a clean spot out 1, 3, 7, 14, 30 days, at most one step a day', () => {
    const ds = [0, 1, 4, 11, 25, 55].map((day) => dec({ at: t0 + day * DAY }));
    const states = [1, 2, 3, 4, 5, 6].map((k) => computeSpotStates(ds.slice(0, k)).get('btn-vs-bb-flop:high-dry')!.intervalDays);
    expect(states).toEqual([1, 3, 7, 14, 30, 30]);
    // ten clean decisions on one day only advance once
    const same = Array.from({ length: 10 }, () => dec({ at: t0 }));
    expect(computeSpotStates(same).get('btn-vs-bb-flop:high-dry')!.intervalDays).toBe(1);
  });
  it('brings a mistake back tomorrow and resets the ladder', () => {
    const ds = [dec({ at: t0 }), dec({ at: t0 + DAY }), dec({ at: t0 + 4 * DAY, evLost: 0.5 })];
    const s = computeSpotStates(ds).get('btn-vs-bb-flop:high-dry')!;
    expect(s.intervalDays).toBe(1);
    const startOfDay = new Date(t0 + 4 * DAY);
    startOfDay.setHours(0, 0, 0, 0);
    expect(s.dueAt).toBe(startOfDay.getTime() + DAY);
  });
  it('treats under 0.05bb as clean', () => {
    const s = computeSpotStates([dec({ evLost: 0.04 })]).get('btn-vs-bb-flop:high-dry')!;
    expect(s.intervalDays).toBe(1);
    expect(computeSpotStates([dec({ evLost: 0.05 }), dec({ evLost: 0.05, at: t0 + DAY })]).get('btn-vs-bb-flop:high-dry')!.intervalDays).toBe(1);
  });
  it('orders due spots worst grade first', () => {
    const ds = [
      dec({ spot: 'a:x', evLost: 0.01 }),
      dec({ spot: 'b:x', evLost: 0.5 }),
      dec({ spot: 'c:x', evLost: 0.08 }),
    ];
    const due = dueSpots(computeSpotStates(ds), t0 + 10 * DAY);
    expect(due.map((s) => s.spot)).toEqual(['b:x', 'c:x', 'a:x']);
  });
});

describe('mastery', () => {
  it('uses the last 20 EV decisions, scaled to a 10-decision grade', () => {
    const ds = [...Array(10).fill(0).map(() => dec({ evLost: 1 })), ...Array(20).fill(0).map(() => dec({ evLost: 0.01 }))];
    const s = computeSpotStates(ds).get('btn-vs-bb-flop:high-dry')!;
    expect(s.avgEvLost).toBeCloseTo(0.01);
    expect(s.grade).toBe('A');
    expect(s.mastered).toBe(true);
  });
  it('masters facts at 95% over the last 30', () => {
    const ok = Array.from({ length: 30 }, (_, i) => dec({ spot: 'pot-odds-blitz:50', evLost: null, correct: i !== 0 }));
    const s = computeSpotStates(ok).get('pot-odds-blitz:50')!;
    expect(s.accuracy).toBeCloseTo(29 / 30);
    expect(s.mastered).toBe(true);
    const two = Array.from({ length: 30 }, (_, i) => dec({ spot: 'pot-odds-blitz:50', evLost: null, correct: i > 1 }));
    expect(computeSpotStates(two).get('pot-odds-blitz:50')!.mastered).toBe(false);
  });
});

describe('gates', () => {
  const stage1 = [
    round('hand-ranking-duel', { score: 25 }),
    round('pot-odds-blitz', { score: 20 }),
  ];
  it('pass when every game of the stage meets its target in Path mode', () => {
    expect(computeGates(stage1, [])[0].passed).toBe(false);
    const all = [...stage1, round('outs-counter', { score: 12 })];
    expect(computeGates(all, [])[0].passed).toBe(true);
    const st = stageStatuses(computeGates(all, []));
    expect(st.get(1)).toBe('passed');
    expect(st.get(2)).toBe('in-progress');
    expect(st.get(3)).toBe('open');
    expect(currentStage(st)).toBe(2);
  });
  it('ignore Practice rounds', () => {
    const all = [...stage1, round('outs-counter', { score: 40, mode: 'practice' })];
    expect(computeGates(all, [])[0].passed).toBe(false);
  });
  it('can be overridden by the player, and the latest override wins', () => {
    expect(computeGates([], [{ gate: 1, on: true, at: t0 }])[0].passed).toBe(true);
    expect(computeGates([], [{ gate: 1, on: true, at: t0 }, { gate: 1, on: false, at: t0 + 1 }])[0].passed).toBe(false);
  });
  it('never lock a stage', () => {
    const fresh = stageStatuses(computeGates([], []));
    expect(fresh.get(1)).toBe('in-progress');
    for (const n of [2, 3, 4, 5, 6, 7, 8]) expect(fresh.get(n)).toBe('open');
    const st = stageStatuses(computeGates([], [{ gate: 1, on: true, at: t0 }, { gate: 2, on: true, at: t0 }]));
    expect(st.get(3)).toBe('in-progress');
  });
});

describe('sessions and long-term standing', () => {
  const facts = (game: string, good: number, total: number, at = t0) =>
    Array.from({ length: total }, (_, i) => dec({ game, spot: `${game}:x`, evLost: null, correct: i < good, at: at + i }));
  it('a 5-question session alone never passes a gate', () => {
    const ds = facts('hand-ranking-duel', 5, 5);
    expect(standing(gameById('hand-ranking-duel')!, ds).met).toBe(false);
    expect(computeGates([round('hand-ranking-duel', { score: 100, n: 5 })], [], ds)[0].met).not.toContain('hand-ranking-duel');
  });
  it('the gate looks at the last 20 decisions', () => {
    const g = gameById('hand-ranking-duel')!;
    expect(standing(g, facts('hand-ranking-duel', 16, WINDOW)).met).toBe(true); // 80%
    expect(standing(g, facts('hand-ranking-duel', 15, WINDOW)).met).toBe(false);
    // old misses fall out of the window
    const ds = [...facts('hand-ranking-duel', 0, 10), ...facts('hand-ranking-duel', 20, 20, t0 + 100)];
    expect(standing(g, ds)).toMatchObject({ n: 20, score: 100, met: true });
    expect(computeGates([], [], ds)[0].met).toContain('hand-ranking-duel');
  });
  it('EV games are graded over the window', () => {
    const g = gameById('btn-vs-bb-flop')!;
    const ds = Array.from({ length: WINDOW }, (_, i) => dec({ game: 'btn-vs-bb-flop', evLost: 0.02, at: t0 + i }));
    expect(standing(g, ds)).toMatchObject({ grade: 'A', met: true });
    expect(standing(g, ds.slice(0, 10)).met).toBe(false);
  });
});
