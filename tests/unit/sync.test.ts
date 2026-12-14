// Server sync against an in-memory PGlite database: union by client UUID,
// duplicates ignored, spot state and gates recomputed, delete removes everything.
import { beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq } from 'drizzle-orm';
import * as schema from '@/db/schema';
import type { DB } from '@/db';
import { applyItems, changesSince, deleteUser, recompute, validate } from '@/lib/server/progress';

let db: DB;
const uid = 'user-1';
const at = Date.UTC(2026, 11, 10, 12);
const decision = (id: string, spot = 'btn-vs-bb-flop:high-dry', evLost = 0.6) => ({
  key: `decision:${id}`, kind: 'decision',
  item: { id, roundId: 'r1', game: 'btn-vs-bb-flop', spot, hand: 'AsKd', action: 'Bet 33%', evLost, correct: null, ms: 900, mode: 'path', at },
});

beforeAll(async () => {
  const client = new PGlite();
  const d = drizzle(client, { schema });
  await migrate(d, { migrationsFolder: 'drizzle' });
  db = d as unknown as DB;
  await db.insert(schema.users).values({ id: uid, email: 'a@b.c', name: 'A' });
});

describe('sync', () => {
  it('rejects oversized batches', () => {
    expect(validate(Array.from({ length: 201 }, (_, i) => decision(`x${i}`)))).toBeNull();
    expect(validate([decision('ok')])).not.toBeNull();
  });
  it('inserts once per client id and recomputes spot state', async () => {
    const items = validate([decision('d1'), decision('d2'), { key: 'round:r1', kind: 'round', item: { id: 'r1', game: 'btn-vs-bb-flop', mode: 'path', score: null, grade: 'C', evLost: 1.1, n: 10, at } }])!;
    const r1 = await applyItems(db, uid, items);
    await recompute(db, uid, r1.spots);
    // the same batch again (a second device, or a retry) changes nothing
    const r2 = await applyItems(db, uid, items);
    await recompute(db, uid, r2.spots);
    expect(r2.accepted).toHaveLength(3);
    const rows = await db.select().from(schema.decisions).where(eq(schema.decisions.userId, uid));
    expect(rows).toHaveLength(2);
    const ss = await db.select().from(schema.spotState);
    expect(ss).toHaveLength(1);
    expect(ss[0].n).toBe(2);
    expect(ss[0].grade).toBe('D');
  });
  it('merges a guest device by union', async () => {
    const guest = validate([decision('d2'), decision('g1', 'pot-odds-blitz:50', 0)])!;
    await applyItems(db, uid, guest);
    const ch = await changesSince(db, uid, null);
    expect(ch.decisions!.map((d) => d.id).sort()).toEqual(['d1', 'd2', 'g1']);
  });
  it('returns only changes after the given time', async () => {
    const later = Date.now() + 1000;
    const ch = await changesSince(db, uid, later);
    expect(ch.decisions).toHaveLength(0);
  });
  it('stores gate overrides and passes the gate', async () => {
    await applyItems(db, uid, validate([{ key: 'gateOverride:x', kind: 'gateOverride', item: { id: 'x', gate: 1, on: true, at } }])!);
    await recompute(db, uid, new Set());
    const g = await db.select().from(schema.gates).where(eq(schema.gates.stage, 1));
    expect(g[0].overridden).toBe(true);
    expect(g[0].passedAt).not.toBeNull();
  });
  it('deletes every row for the user', async () => {
    await deleteUser(db, uid);
    for (const t of [schema.decisions, schema.rounds, schema.spotState, schema.gates]) {
      expect(await db.select().from(t)).toHaveLength(0);
    }
    expect(await db.select().from(schema.users)).toHaveLength(0);
  });
});
