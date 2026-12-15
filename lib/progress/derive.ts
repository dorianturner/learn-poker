// Pure derivations from raw progress: spot state (mastery + spaced repetition),
// gates, stage status and per-game bests. Used on the device and on the server.
import { GAMES, GATE_STAGES, STAGES, GameMeta, gameById, gameHref, gateGames, noteById, noteHref } from '@/content/curriculum';
import { CLEAN_EV, Grade, gradeAtLeast, gradeFromEv, gradeRound } from '@/lib/scoring';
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

export function isClean(d: Decision) {
  return d.evLost !== null ? d.evLost < CLEAN_EV : !!d.correct;
}

/**
 * The Mistake bank: saved mistakes that are still open. A mistake is resolved by
 * a clean replay of it, or by a later clean decision on the same spot and hand.
 * One entry per spot and hand (the latest), so repeated misses do not pile up.
 */
export function openMistakes(decisions: Decision[], isMistake: (d: Decision) => boolean): Decision[] {
  const resolvedIds = new Set<string>();
  const lastClean = new Map<string, number>();
  const sh = (d: Decision) => `${d.spot}|${d.hand}`;
  for (const d of decisions) {
    if (!isClean(d)) continue;
    if (d.replayOf) resolvedIds.add(d.replayOf);
    lastClean.set(sh(d), Math.max(lastClean.get(sh(d)) ?? 0, d.at));
  }
  const latest = new Map<string, Decision>();
  for (const d of decisions) {
    if (!d.detail || d.replayOf || !isMistake(d) || resolvedIds.has(d.id)) continue;
    if ((lastClean.get(sh(d)) ?? -1) > d.at) continue;
    const cur = latest.get(sh(d));
    if (!cur || cur.at < d.at) latest.set(sh(d), d);
  }
  return [...latest.values()].sort((a, b) => b.at - a.at);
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

/** Questions in one session of any game. */
export const SESSION_SIZE = 5;
/** How many recent decisions a game's standing (and its gate) looks at: the last four sessions. */
export const WINDOW = 20;

/** A game's level over its last WINDOW Path decisions. */
export interface Standing {
  /** decisions counted, up to WINDOW */
  n: number;
  /** % of good plays (pct games) */
  score: number | null;
  /** grade from EV lost (grade games) */
  grade: Grade | null;
  /** n reached WINDOW and the level meets the game's target */
  met: boolean;
}

function levelOf(g: GameMeta, recent: Decision[]): Standing {
  const t = g.target;
  if (t.kind === 'grade') {
    const ev = recent.filter((d) => d.evLost !== null).map((d) => d.evLost as number);
    const grade = ev.length ? gradeRound(ev) : null;
    return { n: recent.length, score: null, grade, met: ev.length >= WINDOW && !!grade && gradeAtLeast(grade, t.value) };
  }
  const score = recent.length ? Math.round((100 * recent.filter(isClean).length) / recent.length) : null;
  return { n: recent.length, score, grade: null, met: recent.length >= WINDOW && (score ?? -1) >= t.value };
}

const gameDecisions = (g: GameMeta, ds: Decision[]) =>
  ds.filter((d) => d.game === g.id && d.mode === 'path' && !d.replayOf).sort((a, b) => a.at - b.at);

/** Where a game stands now: its last WINDOW Path decisions against its target. */
export function standing(g: GameMeta, ds: Decision[]): Standing {
  return levelOf(g, gameDecisions(g, ds).slice(-WINDOW));
}

/** When a game's standing first met its target, or null. */
export function firstMetAt(g: GameMeta, ds: Decision[]): number | null {
  const all = gameDecisions(g, ds);
  for (let i = WINDOW; i <= all.length; i++) if (levelOf(g, all.slice(i - WINDOW, i)).met) return all[i - 1].at;
  return null;
}

/**
 * Rounds played before sessions (10 hands, or timed sprints) passed a gate on
 * their own. They still count, so nobody loses a passed stage; 5-hand sessions
 * never do, the gate looks at the last WINDOW decisions instead.
 */
export function legacyMeets(g: GameMeta, r: Round): boolean {
  if (r.n < 10) return false;
  const t = g.target;
  if (g.legacyPoints !== undefined) return (r.score ?? -1) >= g.legacyPoints;
  if (t.kind === 'pct') return (r.score ?? -1) >= t.value;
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

export function computeGates(rounds: Round[], overrides: GateOverride[], decisions: Decision[] = []): GateStatus[] {
  const out: GateStatus[] = [];
  for (const gate of GATE_STAGES) {
    const stage = STAGES.find((s) => s.n === gate)!;
    const met: string[] = [];
    let passedAt = 0;
    const games = gateGames(stage);
    for (const gid of games) {
      const g = gameById(gid)!;
      const legacy = rounds.filter((r) => r.game === gid && r.mode === 'path' && legacyMeets(g, r)).sort((a, b) => a.at - b.at)[0]?.at ?? null;
      const rolling = firstMetAt(g, decisions);
      const at = legacy !== null && rolling !== null ? Math.min(legacy, rolling) : legacy ?? rolling;
      if (at !== null) {
        met.push(gid);
        passedAt = Math.max(passedAt, at);
      }
    }
    const ov = [...overrides].filter((o) => o.gate === gate).sort((a, b) => b.at - a.at)[0];
    const overridden = !!ov?.on;
    const natural = met.length === games.length;
    out.push({ gate, stage: gate, met, total: games.length, passed: natural || overridden, overridden: overridden && !natural, passedAt: natural ? passedAt : ov?.on ? ov.at : null });
  }
  return out;
}

export type StageStatus = 'passed' | 'in-progress' | 'open';

export function stageStatuses(gates: GateStatus[]): Map<number, StageStatus> {
  const passed = new Set(gates.filter((g) => g.passed).map((g) => g.gate));
  const m = new Map<number, StageStatus>();
  let current: number | null = null;
  for (const s of STAGES) {
    // every stage is open from the start; gates only mark a stage as passed.
    // The current stage is the first gated stage not passed yet (stages without games have no gate).
    if (passed.has(s.n)) m.set(s.n, 'passed');
    else if (current === null && GATE_STAGES.includes(s.n)) {
      current = s.n;
      m.set(s.n, 'in-progress');
    } else m.set(s.n, 'open');
  }
  return m;
}

export function currentStage(statuses: Map<number, StageStatus>): number {
  for (const [n, st] of statuses) if (st === 'in-progress') return n;
  return GATE_STAGES[GATE_STAGES.length - 1];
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
  return b.bestScore !== null ? `${Math.round(b.bestScore)}%` : '–';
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
export function dueSpots(spots: Map<string, SpotState>, now: number, games?: Set<string>): SpotState[] {
  const order = { A: 3, B: 2, C: 1, D: 0 } as const;
  return [...spots.values()]
    .filter((s) => s.dueAt <= now && (!games || games.has(s.game)))
    .sort((a, b) => order[a.grade] - order[b.grade] || (b.avgEvLost ?? 0) - (a.avgEvLost ?? 0) || a.dueAt - b.dueAt);
}

/** Every game in a stage (all stages are open). */
export function stageGameIds(): Set<string> {
  return new Set(GAMES.filter((g) => g.stage > 0).map((g) => g.id));
}

export function derive(p: ProgressData, now = Date.now()): Derived {
  // spots of games that no longer exist (or are hidden until their data ships) stay in the raw data but not in views
  const spots = new Map([...computeSpotStates(p.decisions)].filter(([, s]) => gameById(s.game)));
  const gates = computeGates(p.rounds, p.gateOverrides, p.decisions);
  const statuses = stageStatuses(gates);
  return {
    spots, gates, statuses, current: currentStage(statuses), bests: gameBests(p.rounds),
    notesRead: new Set(p.noteReads.map((n) => n.noteId)),
    due: dueSpots(spots, now, stageGameIds()),
  };
}

export interface NextStep { kind: 'note' | 'game' | 'stage'; id: string; title: string; href: string }

/** The next note or unmet game within one stage, or null when the stage has nothing left. */
function stepIn(sn: number, d: Pick<Derived, 'notesRead' | 'gates'>, skipGame?: string): NextStep | null {
  const s = STAGES.find((x) => x.n === sn);
  if (!s) return null;
  const note = s.notes.find((id) => !d.notesRead.has(id));
  if (note) return { kind: 'note', id: note, title: noteById(note)!.title, href: noteHref(note) };
  const met = d.gates.find((g) => g.gate === s.n)?.met ?? [];
  const gs = gateGames(s);
  const game = gs.find((id) => !met.includes(id) && id !== skipGame) ?? gs.find((id) => !met.includes(id));
  if (game) return { kind: 'game', id: game, title: gameById(game)!.title, href: gameHref(game) };
  return null;
}

/**
 * The one thing to do next: in the current stage, the first unread note,
 * then the first game whose gate target is not met yet, else Play.
 * After finishing a game (skipGame), the next step stays in that game's own
 * stage while it has anything left, so a heads-up player is sent on through
 * the Heads-up stage rather than back to Foundations.
 */
export function nextStep(d: Pick<Derived, 'current' | 'notesRead' | 'gates'>, skipGame?: string): NextStep {
  const own = skipGame ? gameById(skipGame)?.stage : undefined;
  return (own && own > 0 ? stepIn(own, d, skipGame) : null)
    ?? stepIn(d.current, d, skipGame)
    ?? { kind: 'stage', id: 'whats-the-play', title: "What's the play?", href: '/play' };
}
