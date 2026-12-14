'use client';
import { useEffect, useRef } from 'react';
import { stageByN } from '@/content/curriculum';
import { useProgress } from './ProgressProvider';

/** Marks the note read when its end scrolls into view. */
export function NoteReadTracker({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { markRead, ready } = useProgress();
  useEffect(() => {
    if (!ready || !ref.current) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        markRead(id);
        io.disconnect();
      }
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [id, markRead, ready]);
  return <div ref={ref} aria-hidden="true" style={{ height: 1 }} />;
}

export function NoteMetaLine({ id, n, m, stageName, minutes }: { id: string; n: number; m: number; stageName: string; minutes: number }) {
  const { d, ready } = useProgress();
  const read = ready && d.notesRead.has(id);
  return (
    <p className="meta" style={{ margin: '8px 0 24px' }}>
      {stageName} · Note {n} of {m} · {minutes} min read · {ready ? (read ? '✓ Read' : 'Unread') : ' '}
    </p>
  );
}

export function LockedNotice({ stage }: { stage: number }) {
  const { d, ready } = useProgress();
  if (!ready || d.statuses.get(stage) !== 'locked') return null;
  const s = stageByN(stage)!;
  return (
    <div className="notice" role="note">
      <b>Locked stage.</b> {s.unlockedBy?.text} You can still read this note, and play its games from Practice.
    </div>
  );
}
