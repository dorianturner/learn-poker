// Server side of sync: insert outbox items (duplicates ignored), recompute spot
// state and gates from the merged decisions, and return changes since a cursor.
//
// Timestamps: server_at is always set by the database clock (now()), and the sync
// cursor comes from the same clock, read before the batch is applied and moved back
// by SYNC_OVERLAP_MS. Writes from other requests that were still in flight when the
// cursor was read are therefore sent again next time instead of being skipped;
// the client merges by id, so a repeat is harmless.
import { and, eq, gt, inArray, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { schema } from '@/db';
import { GATE_STAGES } from '@/content/curriculum';
import { computeGates, computeSpotStates } from '@/lib/progress/derive';
import { isRecordKind, type RecordKind } from '@/lib/progress/records';
import type { Decision, GateOverride, NoteRead, ProgressData, Round, SessionLog, Settings } from '@/lib/progress/types';

const S = schema;
export const MAX_ITEMS = 200;
export const SYNC_OVERLAP_MS = 10_000;
const NOW = sql`now()`;

type Item = { key: string; kind: string; item: Record<string, unknown> };

const str = (x: unknown, max = 200) => (typeof x === 'string' && x.length <= max ? x : null);
const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const time = (x: unknown) => {
  const n = num(x);
  return n !== null && n > 1.5e12 && n < 4e12 ? new Date(n) : null;
};

export function validate(raw: unknown): Item[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_ITEMS) return null;
  const out: Item[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') return null;
    const { key, kind, item } = r as Item;
    if (!str(key) || !str(kind, 20) || !item || typeof item !== 'object') return null;
    out.push({ key, kind, item });
  }
  return out;
}

/** The sync cursor: the database's clock, minus the overlap window. */
export async function syncCursor(db: DB): Promise<number> {
  const r = await db.execute<{ t: string | Date }>(sql`select now() as t`);
  const rows = (Array.isArray(r) ? r : (r as unknown as { rows: { t: string | Date }[] }).rows) as { t: string | Date }[];
  return new Date(rows[0].t).getTime() - SYNC_OVERLAP_MS;
}

interface Batch {
  db: DB;
  userId: string;
  decs: (typeof S.decisions.$inferInsert)[];
  rnds: (typeof S.rounds.$inferInsert)[];
  reads: (typeof S.noteReads.$inferInsert)[];
  spots: Set<string>;
}

/**
 * One handler per record kind (the type requires every kind in lib/progress/records.ts).
 * A malformed item is dropped (still accepted) so it cannot block the client's queue.
 */
const HANDLERS: { [K in RecordKind]: (b: Batch, it: Record<string, unknown>) => Promise<void> } = {
  async decision(b, it) {
    const d = it as unknown as Decision;
    const at = time(d.at);
    if (!str(d.id, 64) || !str(d.game, 40) || !str(d.spot, 80) || !at || (d.mode !== 'path' && d.mode !== 'practice')) return;
    const detail = d.detail !== undefined && JSON.stringify(d.detail).length < 4000 ? d.detail : null;
    b.decs.push({
      id: d.id, userId: b.userId, roundId: str(d.roundId, 64) ?? '', game: d.game, spotId: d.spot, hand: (str(d.hand, 200) ?? '').slice(0, 200),
      action: (str(d.action, 120) ?? '').slice(0, 120), evLostBb: num(d.evLost), correct: typeof d.correct === 'boolean' ? d.correct : null,
      msTaken: Math.max(0, Math.min(3_600_000, Math.round(num(d.ms) ?? 0))), mode: d.mode, createdAt: at, detail, replayOf: str(d.replayOf, 64),
    });
    b.spots.add(d.spot);
  },
  async round(b, it) {
    const r = it as unknown as Round;
    const at = time(r.at);
    if (str(r.id, 64) && str(r.game, 40) && at && (r.mode === 'path' || r.mode === 'practice'))
      b.rnds.push({ id: r.id, userId: b.userId, game: r.game, mode: r.mode, score: num(r.score), grade: str(r.grade, 2), evLostBb: num(r.evLost), n: Math.round(num(r.n) ?? 0), createdAt: at });
  },
  async noteRead(b, it) {
    const n = it as unknown as NoteRead;
    const at = time(n.at);
    if (str(n.noteId, 80) && at) b.reads.push({ userId: b.userId, noteId: n.noteId, readAt: at });
  },
  async gateOverride({ db, userId }, it) {
    const g = it as unknown as GateOverride;
    const at = time(g.at);
    const gate = num(g.gate);
    if (!at || gate === null || !GATE_STAGES.includes(gate)) return;
    const cur = await db.select().from(S.gates).where(and(eq(S.gates.userId, userId), eq(S.gates.stage, gate)));
    if (!cur[0]?.overrideAt || cur[0].overrideAt < at) {
      await db.insert(S.gates).values({ userId, stage: gate, overridden: !!g.on, overrideAt: at })
        .onConflictDoUpdate({ target: [S.gates.userId, S.gates.stage], set: { overridden: !!g.on, overrideAt: at, serverAt: NOW } });
    }
  },
  async session({ db, userId }, it) {
    const s = it as unknown as SessionLog;
    const at = time(s.at);
    if (!str(s.id, 64) || !at || !str(s.date, 10)) return;
    const v = { id: s.id, userId, date: s.date, hands: Math.round(num(s.hands) ?? 0), resultBb: num(s.resultBb) ?? 0, tilt: Math.max(1, Math.min(5, Math.round(num(s.tilt) ?? 3))), note: str(s.note, 1000), createdAt: at };
    await db.insert(S.sessionLogs).values(v).onConflictDoUpdate({ target: [S.sessionLogs.userId, S.sessionLogs.id], set: { ...v, serverAt: NOW } });
  },
  async settings({ db, userId }, it) {
    if (JSON.stringify(it).length >= 8000) return;
    await db.insert(S.settings).values({ userId, json: it }).onConflictDoUpdate({ target: S.settings.userId, set: { json: it, serverAt: NOW } });
  },
};

export async function applyItems(db: DB, userId: string, items: Item[]): Promise<{ accepted: string[]; rejected: string[]; spots: Set<string> }> {
  const accepted: string[] = [];
  const rejected: string[] = [];
  const b: Batch = { db, userId, decs: [], rnds: [], reads: [], spots: new Set() };
  for (const { key, kind, item } of items) {
    // an unknown kind is never accepted: it stays in the client's outbox until a server that knows it
    if (!isRecordKind(kind)) {
      rejected.push(key);
      continue;
    }
    await HANDLERS[kind](b, item);
    accepted.push(key);
  }
  // ids are unique per user ((user_id, id) keys), so two users' identical ids never collide
  if (b.decs.length) await db.insert(S.decisions).values(b.decs).onConflictDoNothing();
  if (b.rnds.length) await db.insert(S.rounds).values(b.rnds).onConflictDoNothing();
  if (b.reads.length) await db.insert(S.noteReads).values(b.reads).onConflictDoNothing();
  return { accepted: [...new Set(accepted)], rejected, spots: b.spots };
}

const toDecision = (r: typeof S.decisions.$inferSelect): Decision => ({
  id: r.id, roundId: r.roundId, game: r.game, spot: r.spotId, hand: r.hand, action: r.action, evLost: r.evLostBb, correct: r.correct,
  ms: r.msTaken, mode: r.mode as Decision['mode'], at: r.createdAt.getTime(), ...(r.detail ? { detail: r.detail } : {}),
  ...(r.replayOf ? { replayOf: r.replayOf } : {}),
});
const toRound = (r: typeof S.rounds.$inferSelect): Round => ({
  id: r.id, game: r.game, mode: r.mode as Round['mode'], score: r.score, grade: r.grade, evLost: r.evLostBb, n: r.n, at: r.createdAt.getTime(),
});

/** Recompute spot_state for the touched spots and the gates table from the merged data. */
export async function recompute(db: DB, userId: string, spots: Set<string>) {
  if (spots.size) {
    const ds = (await db.select().from(S.decisions).where(and(eq(S.decisions.userId, userId), inArray(S.decisions.spotId, [...spots])))).map(toDecision);
    const states = computeSpotStates(ds);
    for (const s of states.values()) {
      const v = { userId, spotId: s.spot, avgEvLost: s.avgEvLost, accuracy: s.accuracy, n: s.n, grade: s.grade, mastered: s.mastered, intervalDays: s.intervalDays, dueAt: new Date(s.dueAt) };
      await db.insert(S.spotState).values(v).onConflictDoUpdate({ target: [S.spotState.userId, S.spotState.spotId], set: v });
    }
  }
  const rs = (await db.select().from(S.rounds).where(and(eq(S.rounds.userId, userId), eq(S.rounds.mode, 'path')))).map(toRound);
  const gRows = await db.select().from(S.gates).where(eq(S.gates.userId, userId));
  const overrides: GateOverride[] = gRows.filter((g) => g.overrideAt).map((g) => ({ gate: g.stage, on: g.overridden, at: g.overrideAt!.getTime() }));
  // gates look at each game's last few Path decisions
  const pathDs = (await db.select().from(S.decisions).where(and(eq(S.decisions.userId, userId), eq(S.decisions.mode, 'path')))).map(toDecision);
  for (const g of computeGates(rs, overrides, pathDs)) {
    const cur = gRows.find((r) => r.stage === g.gate);
    const passedAt = g.passedAt ? new Date(g.passedAt) : null;
    if ((cur?.passedAt?.getTime() ?? null) !== (passedAt?.getTime() ?? null)) {
      await db.insert(S.gates).values({ userId, stage: g.gate, passedAt })
        .onConflictDoUpdate({ target: [S.gates.userId, S.gates.stage], set: { passedAt, serverAt: NOW } });
    }
  }
}

export async function changesSince(db: DB, userId: string, since: number | null): Promise<Partial<ProgressData>> {
  const after = new Date(since ?? 0);
  const [ds, rs, ns, gs, ss, st] = await Promise.all([
    db.select().from(S.decisions).where(and(eq(S.decisions.userId, userId), gt(S.decisions.serverAt, after))),
    db.select().from(S.rounds).where(and(eq(S.rounds.userId, userId), gt(S.rounds.serverAt, after))),
    db.select().from(S.noteReads).where(and(eq(S.noteReads.userId, userId), gt(S.noteReads.serverAt, after))),
    db.select().from(S.gates).where(and(eq(S.gates.userId, userId), gt(S.gates.serverAt, after))),
    db.select().from(S.sessionLogs).where(and(eq(S.sessionLogs.userId, userId), gt(S.sessionLogs.serverAt, after))),
    db.select().from(S.settings).where(and(eq(S.settings.userId, userId), gt(S.settings.serverAt, after))),
  ]);
  return {
    decisions: ds.map(toDecision),
    rounds: rs.map(toRound),
    noteReads: ns.map((n) => ({ noteId: n.noteId, at: n.readAt.getTime() })),
    gateOverrides: gs.filter((g) => g.overrideAt).map((g) => ({ id: `server-${g.stage}`, gate: g.stage, on: g.overridden, at: g.overrideAt!.getTime() }) as GateOverride),
    sessions: ss.map((s) => ({ id: s.id, date: s.date, hands: s.hands, resultBb: s.resultBb, tilt: s.tilt, note: s.note ?? undefined, at: s.createdAt.getTime() })),
    ...(st[0] ? { settings: st[0].json as Settings } : {}),
  };
}

/**
 * Delete a user and everything they own in one statement: every table that holds
 * user data references users with ON DELETE CASCADE, so this is all or nothing.
 */
export async function deleteUser(db: DB, userId: string) {
  await db.delete(S.users).where(eq(S.users.id, userId));
}

export async function logError(db: DB | null, route: string, e: unknown, userId: string | null) {
  try {
    if (db) await db.insert(S.errors).values({ route, userId, message: String(e instanceof Error ? e.stack ?? e.message : e).slice(0, 2000) });
  } catch {
    /* the error log is best-effort */
  }
}
