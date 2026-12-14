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
  /** sprint facts: right or wrong */
  ok: boolean | null;
  /** rounds: bb lost; null for facts */
  evLost: number | null;
  /** a pct-scored decision (Paint the range, Range bet guess) */
  pct?: number;
  /** short line shown after a sprint answer, or the heading of round feedback */
  summary: string;
  rows?: FreqRow[];
  why?: string;
  /** extra lines (solve metadata etc.) */
  footnote?: string;
}

export interface GameEngine<Q = unknown> {
  /** the next question, or null when there is nothing to deal */
  make: (ctx: MakeCtx) => Promise<Q | null> | Q | null;
  judge: (q: Q, answer: unknown) => Verdict;
  /** decisions per round (default 10) */
  roundSize?: number;
  /** spots that have data available (postflop games depend on solved files) */
  available?: () => Promise<string[]>;
  /** compact, stable form saved with a mistake (default: the question itself) */
  serialize?: (q: Q) => unknown;
  /** rebuild a question from its saved form, for Mistake bank replays; null if it can no longer be rebuilt */
  restore?: (data: unknown) => Promise<Q | null> | Q | null;
}
