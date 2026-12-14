// Server side of sync: insert outbox items (duplicates ignored), recompute spot
// state and gates from the merged decisions, and return changes since a time.
import { and, eq, gt, inArray } from 'drizzle-orm';
import type { DB } from '@/db';
import { schema } from '@/db';
import { computeGates, computeSpotStates } from '@/lib/progress/derive';
import type { Decision, GateOverride, NoteRead, ProgressData, Round, SessionLog, Settings } from '@/lib/progress/types';

const S = schema;
export const MAX_ITEMS = 200;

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

export async function applyItems(db: DB, userId: string, items: Item[]): Promise<{ accepted: string[]; spots: Set<string> }> {
  const accepted: string[] = [];
  const spots = new Set<string>();
  const decs: (typeof S.decisions.$inferInsert)[] = [];
  const rnds: (typeof S.rounds.$inferInsert)[] = [];
  const reads: (typeof S.noteReads.$inferInsert)[] = [];
  for (const { key, kind, item: it } of items) {
    if (kind === 'decision') {
      const d = it as unknown as Decision;
      const at = time(d.at);
      if (!str(d.id, 64) || !str(d.game, 40) || !str(d.spot, 80) || !at || (d.mode !== 'path' && d.mode !== 'practice')) {
        accepted.push(key); // drop malformed items rather than block the queue
        continue;
      }
      const detail = d.detail !== undefined && JSON.stringify(d.detail).length < 4000 ? d.detail : null;
      decs.push({
        id: d.id, userId, roundId: str(d.roundId, 64) ?? '', game: d.game, spotId: d.spot, hand: (str(d.hand, 200) ?? '').slice(0, 200),
        action: (str(d.action, 120) ?? '').slice(0, 120), evLostBb: num(d.evLost), correct: typeof d.correct === 'boolean' ? d.correct : null,
        msTaken: Math.max(0, Math.min(3_600_000, Math.round(num(d.ms) ?? 0))), mode: d.mode, createdAt: at, detail,
      });
      spots.add(d.spot);
    } else if (kind === 'round') {
      const r = it as unknown as Round;
      const at = time(r.at);
      if (str(r.id, 64) && str(r.game, 40) && at && (r.mode === 'path' || r.mode === 'practice'))
        rnds.push({ id: r.id, userId, game: r.game, mode: r.mode, score: num(r.score), grade: str(r.grade, 2), evLostBb: num(r.evLost), n: Math.round(num(r.n) ?? 0), createdAt: at });
    } else if (kind === 'noteRead') {
      const n = it as unknown as NoteRead;
      const at = time(n.at);
      if (str(n.noteId, 80) && at) reads.push({ userId, noteId: n.noteId, readAt: at });
    } else if (kind === 'gateOverride') {
      const g = it as unknown as GateOverride;
      const at = time(g.at);
      const gate = num(g.gate);
      if (at && gate !== null && gate >= 1 && gate <= 5) {
        const cur = await db.select().from(S.gates).where(and(eq(S.gates.userId, userId), eq(S.gates.stage, gate)));
        if (!cur[0]?.overrideAt || cur[0].overrideAt < at) {
          await db.insert(S.gates).values({ userId, stage: gate, overridden: !!g.on, overrideAt: at })
            .onConflictDoUpdate({ target: [S.gates.userId, S.gates.stage], set: { overridden: !!g.on, overrideAt: at, serverAt: new Date() } });
        }
      }
    } else if (kind === 'session') {
      const s = it as unknown as SessionLog;
      const at = time(s.at);
      if (str(s.id, 64) && at && str(s.date, 10)) {
        const v = { id: s.id, userId, date: s.date, hands: Math.round(num(s.hands) ?? 0), resultBb: num(s.resultBb) ?? 0, tilt: Math.max(1, Math.min(5, Math.round(num(s.tilt) ?? 3))), note: str(s.note, 1000), createdAt: at };
        await db.insert(S.sessionLogs).values(v).onConflictDoUpdate({ target: S.sessionLogs.id, set: { ...v, serverAt: new Date() }, setWhere: eq(S.sessionLogs.userId, userId) });
      }
    } else if (kind === 'settings') {
      const j = JSON.stringify(it);
      if (j.length < 8000) await db.insert(S.settings).values({ userId, json: it }).onConflictDoUpdate({ target: S.settings.userId, set: { json: it, serverAt: new Date() } });
    }
    accepted.push(key);
  }
  if (decs.length) await db.insert(S.decisions).values(decs).onConflictDoNothing();
  if (rnds.length) await db.insert(S.rounds).values(rnds).onConflictDoNothing();
  if (reads.length) await db.insert(S.noteReads).values(reads).onConflictDoNothing();
  return { accepted: [...new Set(accepted)], spots };
}

const toDecision = (r: typeof S.decisions.$inferSelect): Decision => ({
  id: r.id, roundId: r.roundId, game: r.game, spot: r.spotId, hand: r.hand, action: r.action, evLost: r.evLostBb, correct: r.correct,
  ms: r.msTaken, mode: r.mode as Decision['mode'], at: r.createdAt.getTime(), ...(r.detail ? { detail: r.detail } : {}),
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
  for (const g of computeGates(rs, overrides)) {
    const cur = gRows.find((r) => r.stage === g.gate);
    const passedAt = g.passedAt ? new Date(g.passedAt) : null;
    if ((cur?.passedAt?.getTime() ?? null) !== (passedAt?.getTime() ?? null)) {
      await db.insert(S.gates).values({ userId, stage: g.gate, passedAt })
        .onConflictDoUpdate({ target: [S.gates.userId, S.gates.stage], set: { passedAt, serverAt: new Date() } });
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

export async function deleteUser(db: DB, userId: string) {
  // children first (also covered by ON DELETE CASCADE), then the user and linked accounts
  for (const t of [S.decisions, S.rounds, S.spotState, S.noteReads, S.gates, S.sessionLogs, S.settings, S.accounts] as const) {
    await db.delete(t).where(eq(t.userId, userId));
  }
  await db.delete(S.users).where(eq(S.users.id, userId));
}

export async function logError(db: DB | null, route: string, e: unknown, userId: string | null) {
  try {
    if (db) await db.insert(S.errors).values({ route, userId, message: String(e instanceof Error ? e.stack ?? e.message : e).slice(0, 2000) });
  } catch {
    /* the error log is best-effort */
  }
}
