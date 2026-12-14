// Server sync contracts: record kinds, per-user ids, gates from the curriculum,
// the sync cursor and account deletion. Runs against in-memory PGlite with the real migrations.
import { beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq, sql } from 'drizzle-orm';
import * as schema from '@/db/schema';
import type { DB } from '@/db';
import { applyItems, changesSince, deleteUser, recompute, syncCursor, SYNC_OVERLAP_MS, validate } from '@/lib/server/progress';

let db: DB;
const at = Date.UTC(2026, 11, 10, 12);
const decision = (id: string, extra: Record<string, unknown> = {}) => ({
  key: `decision:${id}`, kind: 'decision',
  item: { id, roundId: 'r1', game: 'open-or-fold', spot: 'open-or-fold:UTG', hand: 'AsKd', action: 'raise', evLost: null, correct: true, ms: 900, mode: 'practice', at, ...extra },
});

beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: 'drizzle' });
  db = d as unknown as DB;
  await db.insert(schema.users).values([{ id: 'u1', email: 'u1@x' }, { id: 'u2', email: 'u2@x' }]);
});

describe('record kinds', () => {
  it('does not accept a kind the server does not know, so it stays queued', async () => {
    const r = await applyItems(db, 'u1', validate([{ key: 'handReview:1', kind: 'handReview', item: { id: '1' } }, decision('k1')])!);
    expect(r.accepted).toEqual(['decision:k1']);
    expect(r.rejected).toEqual(['handReview:1']);
  });
  it('round-trips a replay link', async () => {
    await applyItems(db, 'u1', validate([decision('k2', { replayOf: 'k1' })])!);
    const ch = await changesSince(db, 'u1', null);
    expect(ch.decisions!.find((d) => d.id === 'k2')!.replayOf).toBe('k1');
  });
});

describe('ids are unique per user', () => {
  it('keeps both users’ rows when two users import the same hand', async () => {
    const same = validate([decision('hh-250000123-0'), { key: 'session:s1', kind: 'session', item: { id: 's1', date: '2026-12-10', hands: 100, resultBb: 5, tilt: 2, at } }])!;
    await applyItems(db, 'u1', same);
    await applyItems(db, 'u2', same);
    for (const u of ['u1', 'u2']) {
      const ch = await changesSince(db, u, null);
      expect(ch.decisions!.some((d) => d.id === 'hh-250000123-0'), u).toBe(true);
      expect(ch.sessions!.some((s) => s.id === 's1'), u).toBe(true);
    }
  });
});

describe('gates', () => {
  it('accepts overrides for every gated stage, Heads-up included, and no others', async () => {
    const ov = (gate: number) => ({ key: `gateOverride:g${gate}`, kind: 'gateOverride', item: { id: `g${gate}`, gate, on: true, at } });
    await applyItems(db, 'u1', validate([ov(8), ov(6), ov(7), ov(99)])!);
    await recompute(db, 'u1', new Set());
    const rows = await db.select().from(schema.gates).where(eq(schema.gates.userId, 'u1'));
    const overridden = rows.filter((g) => g.overridden).map((g) => g.stage).sort();
    expect(overridden).toEqual([6, 8]);
  });
});

describe('sync cursor', () => {
  it('comes from the database clock and overlaps, so a write committed late is not skipped', async () => {
    const cursor = await syncCursor(db);
    const [{ now }] = ((await db.execute(sql`select now() as now`)) as unknown as { rows: { now: string }[] }).rows;
    expect(new Date(now).getTime() - cursor).toBeGreaterThanOrEqual(SYNC_OVERLAP_MS - 50);
    // a row whose server_at is a moment before the reader's clock (an in-flight insert from another device)
    await applyItems(db, 'u1', validate([decision('late')])!);
    await db.update(schema.decisions).set({ serverAt: new Date(new Date(now).getTime() - 2000) }).where(eq(schema.decisions.id, 'late'));
    const ch = await changesSince(db, 'u1', cursor);
    expect(ch.decisions!.some((d) => d.id === 'late')).toBe(true);
  });
});

describe('account deletion', () => {
  it('removes the user and every row they own in one statement, leaving others', async () => {
    await deleteUser(db, 'u1');
    for (const t of [schema.decisions, schema.rounds, schema.spotState, schema.gates, schema.sessionLogs, schema.settings, schema.noteReads]) {
      expect((await db.select().from(t).where(eq(t.userId, 'u1'))).length).toBe(0);
    }
    expect((await db.select().from(schema.decisions).where(eq(schema.decisions.userId, 'u2'))).length).toBeGreaterThan(0);
  });
});
