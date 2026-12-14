import { NextResponse } from 'next/server';
import { currentUserId } from '@/auth';
import { getDb } from '@/db';
import { deleteUser, logError } from '@/lib/server/progress';

export const dynamic = 'force-dynamic';

/** Delete account: removes every row for the user. The client then signs out. */
export async function DELETE() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: 'signed out' }, { status: 401 });
  const db = await getDb().catch(() => null);
  if (!db) return NextResponse.json({ error: 'database unavailable' }, { status: 503 });
  try {
    await deleteUser(db, userId);
    return NextResponse.json({ deleted: true });
  } catch (e) {
    await logError(db, '/api/account', e, userId);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
