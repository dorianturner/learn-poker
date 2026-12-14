import type { ComponentType } from 'react';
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

export interface ViewProps<Q> {
  q: Q;
  submit: (answer: unknown) => void;
  /** feedback is showing: inputs are frozen */
  locked: boolean;
  verdict: Verdict | null;
  answer: unknown;
}

export interface GameImpl<Q = unknown> {
  make: (ctx: MakeCtx) => Promise<Q> | Q;
  judge: (q: Q, answer: unknown) => Verdict;
  View: ComponentType<ViewProps<Q>>;
  /** optional custom feedback body for rounds (e.g. a range grid answer) */
  Feedback?: ComponentType<{ q: Q; answer: unknown; verdict: Verdict }>;
  /** decisions per round (default 10) */
  roundSize?: number;
  /** stat cells for the HUD while playing a round */
  hud?: (verdicts: Verdict[]) => { label: string; value: string }[];
  /** spots that have data available (postflop games depend on solved files) */
  available?: () => Promise<string[]>;
  /** compact form saved with a mistake (default: the question itself) */
  serialize?: (q: Q) => unknown;
  /** rebuild a question from its saved form, for Mistake bank replays */
  restore?: (data: unknown) => Promise<Q | null> | Q | null;
  /** key caps shown on the intro screen */
  keys: { key: string; label: string }[];
}

/** Serializable replay of one decision for the Mistake bank. */
export interface Replay {
  game: string;
  q: unknown;
}
