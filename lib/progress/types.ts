export type Mode = 'path' | 'practice';

export interface Decision {
  id: string; // client UUID
  roundId: string;
  game: string;
  spot: string;
  hand: string;
  action: string;
  /** bb lost against the baseline; null for sprint facts (scored right/wrong) */
  evLost: number | null;
  correct: boolean | null;
  ms: number;
  mode: Mode;
  at: number; // epoch ms
  /** enough to replay the decision from the Mistake bank */
  detail?: unknown;
  /** set on a Mistake bank replay: the id of the saved mistake it replays */
  replayOf?: string;
}

export interface Round {
  id: string;
  game: string;
  mode: Mode;
  score: number | null;
  grade: string | null;
  evLost: number | null;
  n: number;
  at: number;
}

export interface NoteRead {
  noteId: string;
  at: number;
}

export interface GateOverride {
  gate: number;
  at: number;
  on: boolean;
}

export interface Settings {
  collapsed: string[];
  [k: string]: unknown;
}

export interface SessionLog {
  id: string;
  date: string; // yyyy-mm-dd
  hands: number;
  resultBb: number;
  tilt: number; // 1-5
  note?: string;
  at: number;
}

export interface ProgressData {
  decisions: Decision[];
  rounds: Round[];
  noteReads: NoteRead[];
  gateOverrides: GateOverride[];
  sessions: SessionLog[];
  settings: Settings;
}

export const emptyProgress = (): ProgressData => ({
  decisions: [], rounds: [], noteReads: [], gateOverrides: [], sessions: [], settings: { collapsed: [] },
});
