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
  /** decisions saved outside a round (e.g. imported hands) */
  addDecisions: (ds: Decision[]) => Promise<void>;
  reload: () => Promise<void>;
  sync: SyncState;
  requestSync: (reason: string) => void;
}

const ProgressCtx = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<ProgressData>(emptyProgress);
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState<SyncState>({ status: 'idle', pending: 0, lastSync: null, signedIn: false });
  const [now, setNow] = useState(() => Date.now());
  const syncing = useRef(false);

  const reload = useCallback(async () => {
    try {
      setData(await store.loadAll());
    } catch {
      // IndexedDB unavailable (private mode): keep in-memory progress
    }
    setReady(true);
  }, []);

  const requestSync = useCallback((reason: string) => {
    if (syncing.current) return;
    syncing.current = true;
    import('@/lib/store/sync')
      .then(({ syncNow }) => syncNow(reason, setSync))
      .then((changed) => (changed ? reload() : undefined))
      .finally(() => {
        syncing.current = false;
      });
  }, [reload]);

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
    setData((p) => ({ ...p, rounds: [...p.rounds, round], decisions: [...p.decisions, ...decisions] }));
    await store.put([
      ...decisions.map((item) => ({ kind: 'decision' as const, item })),
      { kind: 'round' as const, item: round },
    ]).catch(() => {});
    requestSync('round');
  }, [requestSync]);

  const addDecisions = useCallback(async (ds: Decision[]) => {
    setData((p) => ({ ...p, decisions: [...p.decisions, ...ds] }));
    await store.put(ds.map((item) => ({ kind: 'decision' as const, item }))).catch(() => {});
    requestSync('import');
  }, [requestSync]);

  const markRead = useCallback(async (noteId: string) => {
    let added = false;
    setData((p) => {
      if (p.noteReads.some((n) => n.noteId === noteId)) return p;
      added = true;
      return { ...p, noteReads: [...p.noteReads, { noteId, at: Date.now() }] };
    });
    if (added) await store.put([{ kind: 'noteRead', item: { noteId, at: Date.now() } }]).catch(() => {});
  }, []);

  const setSettings = useCallback(async (patch: Partial<Settings>) => {
    let next: Settings = { collapsed: [] };
    setData((p) => {
      next = { ...p.settings, ...patch } as Settings;
      return { ...p, settings: next };
    });
    await store.putSettings(next).catch(() => {});
  }, []);

  const overrideGate = useCallback(async (gate: number, on: boolean) => {
    const item: GateOverride & { id: string } = { id: store.uuid(), gate, on, at: Date.now() };
    setData((p) => ({ ...p, gateOverrides: [...p.gateOverrides, item] }));
    await store.put([{ kind: 'gateOverride', item }]).catch(() => {});
    requestSync('gate');
  }, [requestSync]);

  const addSession = useCallback(async (s: SessionLog) => {
    setData((p) => ({ ...p, sessions: [...p.sessions.filter((x) => x.id !== s.id), s] }));
    await store.put([{ kind: 'session', item: s }]).catch(() => {});
    requestSync('session');
  }, [requestSync]);

  const value = useMemo(
    () => ({ ready, data, d, recordRound, markRead, setSettings, overrideGate, addSession, addDecisions, reload, sync, requestSync }),
    [ready, data, d, recordRound, markRead, setSettings, overrideGate, addSession, addDecisions, reload, sync, requestSync],
  );
  return <ProgressCtx.Provider value={value}>{children}</ProgressCtx.Provider>;
}

export function useProgress() {
  const c = useContext(ProgressCtx);
  if (!c) throw new Error('useProgress outside ProgressProvider');
  return c;
}
