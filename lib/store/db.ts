// IndexedDB: the source of truth on the device, plus the sync outbox.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Decision, GateOverride, NoteRead, ProgressData, Round, SessionLog, Settings } from '@/lib/progress/types';
import { emptyProgress } from '@/lib/progress/types';

export type OutboxKind = 'decision' | 'round' | 'noteRead' | 'gateOverride' | 'session' | 'settings';
export interface OutboxItem {
  key: string; // kind:id
  kind: OutboxKind;
  item: unknown;
}

interface PokerDB extends DBSchema {
  decisions: { key: string; value: Decision; indexes: { at: number } };
  rounds: { key: string; value: Round };
  noteReads: { key: string; value: NoteRead };
  gateOverrides: { key: string; value: GateOverride & { id: string } };
  sessions: { key: string; value: SessionLog };
  kv: { key: string; value: unknown };
  outbox: { key: string; value: OutboxItem };
}

let dbp: Promise<IDBPDatabase<PokerDB>> | null = null;

export function db() {
  if (!dbp) {
    dbp = openDB<PokerDB>('poker-training', 1, {
      upgrade(d) {
        const dec = d.createObjectStore('decisions', { keyPath: 'id' });
        dec.createIndex('at', 'at');
        d.createObjectStore('rounds', { keyPath: 'id' });
        d.createObjectStore('noteReads', { keyPath: 'noteId' });
        d.createObjectStore('gateOverrides', { keyPath: 'id' });
        d.createObjectStore('sessions', { keyPath: 'id' });
        d.createObjectStore('kv');
        d.createObjectStore('outbox', { keyPath: 'key' });
      },
    });
  }
  return dbp;
}

export async function loadAll(): Promise<ProgressData> {
  const d = await db();
  const p = emptyProgress();
  const tx = d.transaction(['decisions', 'rounds', 'noteReads', 'gateOverrides', 'sessions', 'kv']);
  p.decisions = await tx.objectStore('decisions').getAll();
  p.rounds = await tx.objectStore('rounds').getAll();
  p.noteReads = await tx.objectStore('noteReads').getAll();
  p.gateOverrides = await tx.objectStore('gateOverrides').getAll();
  p.sessions = await tx.objectStore('sessions').getAll();
  p.settings = ((await tx.objectStore('kv').get('settings')) as Settings) ?? { collapsed: [] };
  await tx.done;
  return p;
}

type Writable =
  | { kind: 'decision'; item: Decision }
  | { kind: 'round'; item: Round }
  | { kind: 'noteRead'; item: NoteRead }
  | { kind: 'gateOverride'; item: GateOverride & { id: string } }
  | { kind: 'session'; item: SessionLog };

const storeOf = { decision: 'decisions', round: 'rounds', noteRead: 'noteReads', gateOverride: 'gateOverrides', session: 'sessions' } as const;
const idOf = (w: Writable) => (w.kind === 'noteRead' ? w.item.noteId : w.item.id);

/** Write records locally and queue them for sync, in one transaction. */
export async function put(items: Writable[], queue = true) {
  if (!items.length) return;
  const d = await db();
  const tx = d.transaction(['decisions', 'rounds', 'noteReads', 'gateOverrides', 'sessions', 'outbox'], 'readwrite');
  for (const w of items) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (tx.objectStore(storeOf[w.kind]) as any).put(w.item);
    if (queue) await tx.objectStore('outbox').put({ key: `${w.kind}:${idOf(w)}`, kind: w.kind, item: w.item });
  }
  await tx.done;
}

export async function putSettings(s: Settings, queue = true) {
  const d = await db();
  const tx = d.transaction(['kv', 'outbox'], 'readwrite');
  await tx.objectStore('kv').put(s, 'settings');
  if (queue) await tx.objectStore('outbox').put({ key: 'settings:me', kind: 'settings', item: s });
  await tx.done;
}

export async function outbox(limit = 200): Promise<OutboxItem[]> {
  const d = await db();
  const all = await d.getAll('outbox');
  return all.slice(0, limit);
}

export async function outboxCount() {
  return (await db()).count('outbox');
}

export async function clearOutbox(keys: string[]) {
  const d = await db();
  const tx = d.transaction('outbox', 'readwrite');
  for (const k of keys) await tx.store.delete(k);
  await tx.done;
}

export async function getKv<T>(k: string): Promise<T | undefined> {
  return (await (await db()).get('kv', k)) as T | undefined;
}
export async function setKv(k: string, v: unknown) {
  await (await db()).put('kv', v, k);
}

/** Merge server state into the device without re-queueing it. */
export async function mergeFromServer(p: Partial<ProgressData>) {
  await put([
    ...(p.decisions ?? []).map((item) => ({ kind: 'decision' as const, item })),
    ...(p.rounds ?? []).map((item) => ({ kind: 'round' as const, item })),
    ...(p.noteReads ?? []).map((item) => ({ kind: 'noteRead' as const, item })),
    ...(p.gateOverrides ?? []).map((item) => ({ kind: 'gateOverride' as const, item: item as GateOverride & { id: string } })),
    ...(p.sessions ?? []).map((item) => ({ kind: 'session' as const, item })),
  ], false);
  if (p.settings) await putSettings(p.settings, false);
}

export async function wipeLocal() {
  const d = await db();
  const names = ['decisions', 'rounds', 'noteReads', 'gateOverrides', 'sessions', 'kv', 'outbox'] as const;
  const tx = d.transaction([...names], 'readwrite');
  for (const n of names) await tx.objectStore(n).clear();
  await tx.done;
}

export const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });
