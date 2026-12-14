'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { gameById } from '@/content/curriculum';
import { spotLabel } from '@/content/spots';
import type { Mode } from '@/lib/progress/types';
import { useProgress } from '../ProgressProvider';
import { GameFrame, type Source } from './GameFrame';
import { loadGame } from './registry';
import type { GameImpl } from './types';

function Inner({ id }: { id: string }) {
  const meta = gameById(id)!;
  const params = useSearchParams();
  const spot = params.get('spot') ?? undefined;
  const { d, ready } = useProgress();
  const locked = ready && meta.stage > 0 && d.statuses.get(meta.stage) === 'locked';
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'practice' ? 'practice' : 'path');
  const [impl, setImpl] = useState<GameImpl | null>(null);

  useEffect(() => {
    if (locked) setMode('practice');
  }, [locked]);
  useEffect(() => {
    let live = true;
    loadGame(id).then((g) => live && setImpl(g));
    return () => {
      live = false;
    };
  }, [id]);

  const source: Source | null = useMemo(() => {
    if (!impl) return null;
    const kind = meta.type;
    return {
      kind,
      size: kind === 'sprint' ? 1000 : impl.roundSize ?? 10,
      seconds: meta.seconds,
      scoring: kind === 'sprint' ? 'points' : meta.target.kind === 'pct' ? 'pct' : 'grade',
      next: async (index, rand) => {
        const q = await impl.make({ rand, spot, mode, index });
        return q === null ? null : { game: id, impl, q };
      },
    };
  }, [id, impl, meta, mode, spot]);

  const counts = mode === 'path' && !locked && meta.stage > 0;

  return (
    <div className="page">
      {locked ? <p className="notice">Practice only: this stage is still locked, so the round will not count.</p> : null}
      {spot ? <p className="meta" style={{ marginTop: 0 }}>Drill: {spotLabel(spot)} · <Link href={`/g/${id}${mode === 'practice' ? '?mode=practice' : ''}`}>All spots</Link></p> : null}
      {source && impl ? (
        <GameFrame
          key={`${mode}-${spot ?? ''}`}
          meta={meta}
          source={source}
          mode={mode}
          counts={counts}
        />
      ) : (
        <div className="frame"><div className="stage center"><p className="meta">Loading game…</p></div></div>
      )}
    </div>
  );
}

export function GamePage({ id }: { id: string }) {
  return (
    <Suspense fallback={<div className="frame"><div className="stage center"><p className="meta">Loading game…</p></div></div>}>
      <Inner id={id} />
    </Suspense>
  );
}
