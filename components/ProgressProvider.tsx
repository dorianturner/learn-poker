'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Decision, GateOverride, ProgressData, Round, SessionLog, Settings } from '@/lib/progress/types';
import { emptyProgress } from '@/lib/progress/types';
import { derive, type Derived } from '@/lib/progress/derive';
import * as store from '@/lib/store/db';
import type { SyncState } from '@/lib/store/sync';

interface Ctx {
  ready: boolean;
  data: ProgressData;
  d: Derived;
  recordRound: (round: Round, decisions: Decision[]) => Promise<void>;
  markRead: (noteId: string) => Promise<void>;
  setSettings: (patch: Partial<Settings>) => Promise<void>;
  overrideGate: (gate: number, on: boolean) => Promise<void>;
  addSession: (s: SessionLog) => Promise<void>;
  /** decisions saved outside a round (e.g. imported hands); merged by id, so re-importing adds nothing */
  addDecisions: (ds: Decision[]) => Promise<void>;
  reload: () => Promise<void>;
  sync: SyncState;
  /** start a sync, or join the one already running; resolves when it ends */
  requestSync: (reason: string) => Promise<void>;
  /**
   * Clear this device (sign-out, account deletion): stops new syncs, waits for the
   * running one to finish, then wipes local storage, so nothing is written back after.
   */
  wipeDevice: () => Promise<void>;
}

const ProgressCtx = createContext<Ctx | null>(null);

/** Merge records by id: later copies replace earlier ones. */
function mergeById<T extends { id: string }>(prev: T[], add: T[]): T[] {
  const ids = new Set(add.map((x) => x.id));
  return [...prev.filter((x) => !ids.has(x.id)), ...add];
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [data, setDataState] = useState<ProgressData>(emptyProgress);
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState<SyncState>({ status: 'idle', pending: 0, lastSync: null, signedIn: false });
  const [now, setNow] = useState(() => Date.now());
  const inFlight = useRef<Promise<void> | null>(null);
  const blocked = useRef(false);
  // The latest state, so a mutation can compute its next value (and what to persist)
  // synchronously, outside React's updater queue. Updaters stay pure.
  const dataRef = useRef(data);
  const update = useCallback((fn: (p: ProgressData) => ProgressData) => {
    const next = fn(dataRef.current);
    dataRef.current = next;
    setDataState(next);
    return next;
  }, []);

  const reload = useCallback(async () => {
    try {
      const loaded = await store.loadAll();
      update(() => loaded);
    } catch {
      // IndexedDB unavailable (private mode): keep in-memory progress
    }
    setReady(true);
  }, [update]);

  const requestSync = useCallback((reason: string): Promise<void> => {
    if (blocked.current) return Promise.resolve();
    if (inFlight.current) return inFlight.current;
    const p = import('@/lib/store/sync')
      .then(({ syncNow }) => syncNow(reason, setSync))
      .then((changed) => (changed && !blocked.current ? reload() : undefined))
      .catch(() => undefined)
      .finally(() => {
        inFlight.current = null;
      });
    inFlight.current = p;
    return p;
  }, [reload]);

  const wipeDevice = useCallback(async () => {
    blocked.current = true;
    try {
      await inFlight.current;
      await store.wipeLocal();
      update(() => emptyProgress());
    } finally {
      blocked.current = false;
    }
  }, [update]);

  useEffect(() => {
    reload().then(() => requestSync('start'));
    const onHide = () => document.visibilityState === 'hidden' && requestSync('background');
    const onOnline = () => requestSync('online');
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('online', onOnline);
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('online', onOnline);
      clearInterval(t);
    };
  }, [reload, requestSync]);

  const d = useMemo(() => derive(data, now), [data, now]);

  const recordRound = useCallback(async (round: Round, decisions: Decision[]) => {
    update((p) => ({ ...p, rounds: mergeById(p.rounds, [round]), decisions: mergeById(p.decisions, decisions) }));
    await store.put([
      ...decisions.map((item) => ({ kind: 'decision' as const, item })),
      { kind: 'round' as const, item: round },
    ]).catch(() => {});
    requestSync('round');
  }, [requestSync, update]);

  const addDecisions = useCallback(async (ds: Decision[]) => {
    update((p) => ({ ...p, decisions: mergeById(p.decisions, ds) }));
    await store.put(ds.map((item) => ({ kind: 'decision' as const, item }))).catch(() => {});
    requestSync('import');
  }, [requestSync, update]);

  const markRead = useCallback(async (noteId: string) => {
    if (dataRef.current.noteReads.some((n) => n.noteId === noteId)) return;
    const item = { noteId, at: Date.now() };
    update((p) => ({ ...p, noteReads: [...p.noteReads, item] }));
    await store.put([{ kind: 'noteRead', item }]).catch(() => {});
  }, [update]);

  const setSettings = useCallback(async (patch: Partial<Settings>) => {
    const next = update((p) => ({ ...p, settings: { ...p.settings, ...patch } as Settings })).settings;
    await store.putSettings(next).catch(() => {});
  }, [update]);

  const overrideGate = useCallback(async (gate: number, on: boolean) => {
    const item: GateOverride & { id: string } = { id: store.uuid(), gate, on, at: Date.now() };
    update((p) => ({ ...p, gateOverrides: [...p.gateOverrides, item] }));
    await store.put([{ kind: 'gateOverride', item }]).catch(() => {});
    requestSync('gate');
  }, [requestSync, update]);

  const addSession = useCallback(async (s: SessionLog) => {
    update((p) => ({ ...p, sessions: mergeById(p.sessions, [s]) }));
    await store.put([{ kind: 'session', item: s }]).catch(() => {});
    requestSync('session');
  }, [requestSync, update]);

  const value = useMemo(
    () => ({ ready, data, d, recordRound, markRead, setSettings, overrideGate, addSession, addDecisions, reload, sync, requestSync, wipeDevice }),
    [ready, data, d, recordRound, markRead, setSettings, overrideGate, addSession, addDecisions, reload, sync, requestSync, wipeDevice],
  );
  return <ProgressCtx.Provider value={value}>{children}</ProgressCtx.Provider>;
}

export function useProgress() {
  const c = useContext(ProgressCtx);
  if (!c) throw new Error('useProgress outside ProgressProvider');
  return c;
}
