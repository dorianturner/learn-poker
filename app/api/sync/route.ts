import { NextResponse } from 'next/server';
import { currentUserId } from '@/auth';
import { getDb } from '@/db';
import { applyItems, changesSince, logError, recompute, syncCursor, validate } from '@/lib/server/progress';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: 'signed out' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const items = validate(body?.items);
  if (!items) return NextResponse.json({ error: 'bad request: at most 200 items' }, { status: 400 });
  const since = typeof body?.since === 'number' ? body.since : null;
  const db = await getDb().catch(() => null);
  if (!db) return NextResponse.json({ error: 'database unavailable' }, { status: 503 });
  try {
    // the cursor comes from the database clock, read before anything is applied (see syncCursor)
    const serverTime = await syncCursor(db);
    const { accepted, rejected, spots } = await applyItems(db, userId, items);
    await recompute(db, userId, spots);
    const changes = await changesSince(db, userId, since);
    return NextResponse.json({ accepted, rejected, changes, serverTime });
  } catch (e) {
    await logError(db, '/api/sync', e, userId);
    return NextResponse.json({ error: 'sync failed' }, { status: 500 });
  }
}
