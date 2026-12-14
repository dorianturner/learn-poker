import type { ComponentType } from 'react';
import type { GameEngine, Verdict } from '@/lib/games/types';

export type { FreqRow, GameEngine, MakeCtx, Verdict } from '@/lib/games/types';

export interface ViewProps<Q> {
  q: Q;
  submit: (answer: unknown) => void;
  /** feedback is showing: inputs are frozen */
  locked: boolean;
  verdict: Verdict | null;
  answer: unknown;
}

/** A playable game: an engine (lib/games or inline) plus the React that renders it. */
export interface GameImpl<Q = unknown> extends GameEngine<Q> {
  View: ComponentType<ViewProps<Q>>;
  /** optional custom feedback body for rounds (e.g. a range grid answer) */
  Feedback?: ComponentType<{ q: Q; answer: unknown; verdict: Verdict }>;
  /** stat cells for the HUD while playing a round */
  hud?: (verdicts: Verdict[]) => { label: string; value: string }[];
  /** key caps shown on the intro screen */
  keys: { key: string; label: string }[];
}

/** Serializable replay of one decision for the Mistake bank. */
export interface Replay {
  game: string;
  q: unknown;
}
