// The contract every game engine meets. Engines are plain TypeScript (no React):
// they deal a question, judge an answer, and save/restore a question for the
// Mistake bank. Views live in components/game/games and only render.
import type { Mode } from '@/lib/progress/types';

export interface MakeCtx {
  rand: () => number;
  /** restrict to one spot (Drill links, Today, Mistake bank) */
  spot?: string;
  mode: Mode;
  /** index of this decision in the round */
  index: number;
}

export interface FreqRow {
  label: string;
  freq: number; // 0..1 solver or chart frequency
  evLoss: number | null; // bb lost vs best
  chosen: boolean;
}

export interface Verdict {
  spot: string;
  hand: string;
  action: string; // label of what the player did
  /** fact games: right or wrong (null for EV-graded decisions) */
  ok: boolean | null;
  /** rounds: bb lost; null for facts */
  evLost: number | null;
  /** a pct-scored decision (Paint the range, Range bet guess) */
  pct?: number;
  /** the heading of the feedback */
  summary: string;
  rows?: FreqRow[];
  why?: string;
  /** extra lines (solve metadata etc.) */
  footnote?: string;
  /** facts that pick the rule-of-thumb card for this spot (content/heuristics.ts) */
  heuristic?: { heroIP?: boolean; group?: string; bigBet?: boolean; seat?: string; villain?: string; chart?: string };
  /** what the solve does in this kind of spot overall, shown under the rule of thumb */
  stat?: string;
}

export interface GameEngine<Q = unknown> {
  /** the next question, or null when there is nothing to deal */
  make: (ctx: MakeCtx) => Promise<Q | null> | Q | null;
  judge: (q: Q, answer: unknown) => Verdict;
  /** spots that have data available (postflop games depend on solved files) */
  available?: () => Promise<string[]>;
  /** compact, stable form saved with a mistake (default: the question itself) */
  serialize?: (q: Q) => unknown;
  /** rebuild a question from its saved form, for Mistake bank replays; null if it can no longer be rebuilt */
  restore?: (data: unknown) => Promise<Q | null> | Q | null;
}
