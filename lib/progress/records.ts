// The record-kind contract shared by the device store, the sync client and the server.
// Adding a kind means adding it here; the type checker then points at every place
// that must handle it (IndexedDB store, server handler, merge), and the server
// refuses kinds it does not know instead of dropping them.
import type { Decision, GateOverride, NoteRead, ProgressData, Round, SessionLog, Settings } from './types';

export const RECORD_KINDS = ['decision', 'round', 'noteRead', 'gateOverride', 'session', 'settings'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

export interface RecordTypes {
  decision: Decision;
  round: Round;
  noteRead: NoteRead;
  gateOverride: GateOverride & { id: string };
  session: SessionLog;
  settings: Settings;
}

/** One record of any kind, tagged with its kind. */
export type AnyRecord = { [K in RecordKind]: { kind: K; item: RecordTypes[K] } }[RecordKind];
/** Kinds stored as lists (settings is a single document). */
export type ListKind = Exclude<RecordKind, 'settings'>;

export const isRecordKind = (k: unknown): k is RecordKind => typeof k === 'string' && (RECORD_KINDS as readonly string[]).includes(k);

/** The id of a record within its kind. */
export const ID_OF: { [K in RecordKind]: (x: RecordTypes[K]) => string } = {
  decision: (x) => x.id,
  round: (x) => x.id,
  noteRead: (x) => x.noteId,
  gateOverride: (x) => x.id,
  session: (x) => x.id,
  settings: () => 'me',
};
export const recordKey = (r: AnyRecord) => `${r.kind}:${(ID_OF[r.kind] as (x: unknown) => string)(r.item)}`;

/** Where each list kind lives in ProgressData. */
export const DATA_FIELD = {
  decision: 'decisions',
  round: 'rounds',
  noteRead: 'noteReads',
  gateOverride: 'gateOverrides',
  session: 'sessions',
} as const satisfies { [K in ListKind]: keyof ProgressData };

/** Records in a (partial) ProgressData, tagged by kind: the inverse of DATA_FIELD. */
export function recordsOf(p: Partial<ProgressData>): AnyRecord[] {
  const out: AnyRecord[] = [];
  for (const kind of Object.keys(DATA_FIELD) as ListKind[]) {
    for (const item of (p[DATA_FIELD[kind]] ?? []) as unknown[]) out.push({ kind, item } as AnyRecord);
  }
  if (p.settings) out.push({ kind: 'settings', item: p.settings });
  return out;
}
