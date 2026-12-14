// Outbox sync: one batch per round end, background, coming online or app start.
// Guests have no session, so /api/sync answers 401 and the outbox simply waits.
import * as store from './db';
import { getSession } from '@/lib/auth-client';
import type { ProgressData } from '@/lib/progress/types';
import { recordsOf } from '@/lib/progress/records';

export interface SyncState {
  status: 'idle' | 'syncing' | 'offline' | 'error' | 'guest';
  pending: number;
  lastSync: number | null;
  signedIn: boolean;
}

const BATCH = 200;

export async function syncNow(_reason: string, set: (s: SyncState) => void): Promise<boolean> {
  let changed = false;
  let lastSync = (await store.getKv<number>('lastSync').catch(() => undefined)) ?? null;
  const pending = await store.outboxCount().catch(() => 0);
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    set({ status: 'offline', pending, lastSync, signedIn: false });
    return false;
  }
  // guests never call the data routes
  if (!(await getSession())) {
    set({ status: 'guest', pending, lastSync, signedIn: false });
    return false;
  }
  set({ status: 'syncing', pending, lastSync, signedIn: true });
  try {
    // a new device (or a reinstall) pulls the full state first
    if (lastSync === null) {
      const r = await fetch('/api/progress', { credentials: 'same-origin' });
      if (r.status === 401) {
        set({ status: 'guest', pending, lastSync, signedIn: false });
        return false;
      }
      if (r.ok) {
        const full = (await r.json()) as { progress: Partial<ProgressData>; serverTime: number };
        await store.mergeFromServer(full.progress);
        lastSync = full.serverTime;
        await store.setKv('lastSync', lastSync);
        changed = true;
      }
    }
    for (let guard = 0; guard < 50; guard++) {
      const items = await store.outbox(BATCH);
      const r = await fetch('/api/sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ since: lastSync, items }),
      });
      if (r.status === 401) {
        set({ status: 'guest', pending: await store.outboxCount(), lastSync, signedIn: false });
        return changed;
      }
      if (!r.ok) throw new Error(`sync ${r.status}`);
      const res = (await r.json()) as { accepted: string[]; changes: Partial<ProgressData>; serverTime: number };
      await store.clearOutbox(res.accepted);
      const c = res.changes;
      if (recordsOf(c).length > 0) {
        await store.mergeFromServer(c);
        changed = true;
      }
      lastSync = res.serverTime;
      await store.setKv('lastSync', lastSync);
      // a full batch the server would not take (kinds it does not know yet) stays queued: stop rather than spin
      if (items.length < BATCH || res.accepted.length === 0) break;
    }
    set({ status: 'idle', pending: await store.outboxCount(), lastSync, signedIn: true });
  } catch {
    set({ status: 'error', pending: await store.outboxCount().catch(() => 0), lastSync, signedIn: false });
  }
  return changed;
}
