import { NextResponse } from 'next/server';
import { currentUserId } from '@/auth';
import { getDb } from '@/db';
import { changesSince, logError, syncCursor } from '@/lib/server/progress';

export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: 'signed out' }, { status: 401 });
  const db = await getDb().catch(() => null);
  if (!db) return NextResponse.json({ error: 'database unavailable' }, { status: 503 });
  try {
    // the cursor comes from the database clock, read before anything is applied (see syncCursor)
    const serverTime = await syncCursor(db);
    return NextResponse.json({ progress: await changesSince(db, userId, null), serverTime });
  } catch (e) {
    await logError(db, '/api/progress', e, userId);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
