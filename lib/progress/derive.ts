// Pure derivations from raw progress: spot state (mastery + spaced repetition),
// gates, stage status and per-game bests. Used on the device and on the server.
import { GAMES, STAGES, GameMeta, gameById, gameHref, noteById, noteHref } from '@/content/curriculum';
import { CLEAN_EV, Grade, gradeAtLeast, gradeFromEv } from '@/lib/scoring';
import type { Decision, GateOverride, ProgressData, Round } from './types';

export const DAY = 86_400_000;
export const INTERVALS = [1, 3, 7, 14, 30];

export interface SpotState {
  spot: string;
  game: string;
  n: number;
  /** rolling mean bb lost per decision over the last 20 EV-scored decisions */
  avgEvLost: number | null;
  /** accuracy over the last 30 right/wrong answers */
  accuracy: number | null;
  grade: Grade;
  mastered: boolean;
  intervalDays: number;
  dueAt: number;
  lastAt: number;
}

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

function isClean(d: Decision) {
  return d.evLost !== null ? d.evLost < CLEAN_EV : !!d.correct;
}

/** Grade for a spot. EV spots: mean loss per decision scaled to a 10-decision round. */
export function spotGrade(avgEv: number | null, accuracy: number | null): Grade {
  if (avgEv !== null) return gradeFromEv(avgEv * 10);
  if (accuracy === null) return 'D';
  if (accuracy >= 0.95) return 'A';
  if (accuracy >= 0.85) return 'B';
  if (accuracy >= 0.7) return 'C';
  return 'D';
}

export function computeSpotStates(decisions: Decision[]): Map<string, SpotState> {
  const bySpot = new Map<string, Decision[]>();
  for (const d of [...decisions].sort((a, b) => a.at - b.at)) {
    const arr = bySpot.get(d.spot) ?? [];
    arr.push(d);
    bySpot.set(d.spot, arr);
  }
  const out = new Map<string, SpotState>();
  for (const [spot, ds] of bySpot) {
    // spaced repetition: a clean decision moves one step out (at most once a day); a mistake resets to tomorrow
    let step = -1, dueAt = 0, lastAdvanceDay = -1;
    for (const d of ds) {
      const day = startOfDay(d.at);
      if (isClean(d)) {
        if (day !== lastAdvanceDay) {
          step = Math.min(step + 1, INTERVALS.length - 1);
          lastAdvanceDay = day;
        }
        dueAt = day + INTERVALS[Math.max(step, 0)] * DAY;
      } else {
        step = -1;
        lastAdvanceDay = day;
        dueAt = day + DAY;
      }
    }
    const ev = ds.filter((d) => d.evLost !== null).slice(-20);
    const facts = ds.filter((d) => d.evLost === null).slice(-30);
    const avgEvLost = ev.length ? ev.reduce((a, d) => a + (d.evLost as number), 0) / ev.length : null;
    const accuracy = facts.length ? facts.filter((d) => d.correct).length / facts.length : null;
    const grade = spotGrade(avgEvLost, accuracy);
    const mastered = avgEvLost !== null ? grade === 'A' && ev.length >= 5 : accuracy !== null && accuracy >= 0.95 && facts.length >= 10;
    out.set(spot, {
      spot, game: ds[ds.length - 1].game, n: ds.length, avgEvLost, accuracy, grade, mastered,
      intervalDays: INTERVALS[Math.max(step, 0)], dueAt, lastAt: ds[ds.length - 1].at,
    });
  }
  return out;
}

/** Does a Path round meet a game's gate target? */
export function meetsTarget(g: GameMeta, r: Round): boolean {
  const t = g.target;
  if (t.kind === 'points' || t.kind === 'pct') return (r.score ?? -1) >= t.value;
  return r.grade !== null && gradeAtLeast(r.grade as Grade, t.value);
}

export interface GateStatus {
  gate: number;
  stage: number;
  met: string[]; // game ids meeting target in path mode
  total: number;
  passed: boolean;
  overridden: boolean;
  passedAt: number | null;
}

export function computeGates(rounds: Round[], overrides: GateOverride[]): GateStatus[] {
  const out: GateStatus[] = [];
  for (let gate = 1; gate <= 5; gate++) {
    const stage = STAGES.find((s) => s.n === gate)!;
    const met: string[] = [];
    let passedAt = 0;
    for (const gid of stage.games) {
      const g = gameById(gid)!;
      const hit = rounds.filter((r) => r.game === gid && r.mode === 'path' && meetsTarget(g, r)).sort((a, b) => a.at - b.at)[0];
      if (hit) {
        met.push(gid);
        passedAt = Math.max(passedAt, hit.at);
      }
    }
    const ov = [...overrides].filter((o) => o.gate === gate).sort((a, b) => b.at - a.at)[0];
    const overridden = !!ov?.on;
    const natural = met.length === stage.games.length;
    out.push({ gate, stage: gate, met, total: stage.games.length, passed: natural || overridden, overridden: overridden && !natural, passedAt: natural ? passedAt : ov?.on ? ov.at : null });
  }
  return out;
}

export type StageStatus = 'passed' | 'in-progress' | 'open' | 'locked';

export function stageStatuses(gates: GateStatus[]): Map<number, StageStatus> {
  const passed = new Set(gates.filter((g) => g.passed).map((g) => g.gate));
  const m = new Map<number, StageStatus>();
  let current: number | null = null;
  for (const s of STAGES) {
    const unlocked = !s.unlockedBy || passed.has(s.unlockedBy.gate);
    if (!unlocked) m.set(s.n, 'locked');
    else if (s.n <= 5 && passed.has(s.n)) m.set(s.n, 'passed');
    else if (current === null && s.n <= 6) {
      current = s.n;
      m.set(s.n, 'in-progress');
    } else m.set(s.n, 'open');
  }
  return m;
}

export function currentStage(statuses: Map<number, StageStatus>): number {
  for (const [n, st] of statuses) if (st === 'in-progress') return n;
  return 6;
}

export interface GameBest {
  game: string;
  rounds: number;
  bestScore: number | null; // points or pct
  bestGrade: Grade | null;
  bestEv: number | null;
  lastPlayed: number;
  trend: (number | null)[]; // last 10 scores, or EV lost for graded rounds
}

export function gameBests(rounds: Round[]): Map<string, GameBest> {
  const m = new Map<string, GameBest>();
  for (const r of [...rounds].sort((a, b) => a.at - b.at)) {
    const b = m.get(r.game) ?? { game: r.game, rounds: 0, bestScore: null, bestGrade: null, bestEv: null, lastPlayed: 0, trend: [] };
    b.rounds++;
    b.lastPlayed = r.at;
    if (r.score !== null) b.bestScore = Math.max(b.bestScore ?? -Infinity, r.score);
    if (r.grade && (!b.bestGrade || gradeAtLeast(r.grade as Grade, b.bestGrade))) b.bestGrade = r.grade as Grade;
    if (r.evLost !== null) b.bestEv = Math.min(b.bestEv ?? Infinity, r.evLost);
    b.trend = [...b.trend, r.evLost ?? r.score].slice(-10);
    m.set(r.game, b);
  }
  return m;
}

/** Badge text for a game row: grade for EV games, best score for the others. */
export function gameBadge(g: GameMeta, b?: GameBest): string {
  if (!b) return 'new';
  if (g.target.kind === 'grade') return b.bestGrade ?? '–';
  if (g.target.kind === 'pct') return b.bestScore !== null ? `${Math.round(b.bestScore)}%` : '–';
  return b.bestScore !== null ? String(b.bestScore) : '–';
}

export interface Derived {
  spots: Map<string, SpotState>;
  gates: GateStatus[];
  statuses: Map<number, StageStatus>;
  current: number;
  bests: Map<string, GameBest>;
  notesRead: Set<string>;
  due: SpotState[];
}

/** Spots due now, worst grade first, then most overdue. */
export function dueSpots(spots: Map<string, SpotState>, now: number, unlockedGames?: Set<string>): SpotState[] {
  const order = { A: 3, B: 2, C: 1, D: 0 } as const;
  return [...spots.values()]
    .filter((s) => s.dueAt <= now && (!unlockedGames || unlockedGames.has(s.game)))
    .sort((a, b) => order[a.grade] - order[b.grade] || (b.avgEvLost ?? 0) - (a.avgEvLost ?? 0) || a.dueAt - b.dueAt);
}

export function unlockedGameIds(statuses: Map<number, StageStatus>): Set<string> {
  return new Set(GAMES.filter((g) => g.stage > 0 && statuses.get(g.stage) !== 'locked').map((g) => g.id));
}

export function derive(p: ProgressData, now = Date.now()): Derived {
  const spots = computeSpotStates(p.decisions);
  const gates = computeGates(p.rounds, p.gateOverrides);
  const statuses = stageStatuses(gates);
  return {
    spots, gates, statuses, current: currentStage(statuses), bests: gameBests(p.rounds),
    notesRead: new Set(p.noteReads.map((n) => n.noteId)),
    due: dueSpots(spots, now, unlockedGameIds(statuses)),
  };
}

export interface NextStep { kind: 'note' | 'game' | 'stage'; id: string; title: string; href: string }

/**
 * The one thing to do next: in the current stage, the first unread note,
 * then the first game whose gate target is not met yet, else Play.
 */
export function nextStep(d: Pick<Derived, 'current' | 'notesRead' | 'gates'>, skipGame?: string): NextStep {
  const s = STAGES.find((x) => x.n === d.current)!;
  const note = s.notes.find((id) => !d.notesRead.has(id));
  if (note) return { kind: 'note', id: note, title: noteById(note)!.title, href: noteHref(note) };
  const met = d.gates.find((g) => g.gate === s.n)?.met ?? [];
  const game = s.games.find((id) => !met.includes(id) && id !== skipGame) ?? s.games.find((id) => !met.includes(id));
  if (game) return { kind: 'game', id: game, title: gameById(game)!.title, href: gameHref(game) };
  return { kind: 'stage', id: 'whats-the-play', title: "What's the play?", href: '/play' };
}
