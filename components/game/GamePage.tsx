'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { gameById } from '@/content/curriculum';
import { spotLabel } from '@/content/spots';
import type { Mode } from '@/lib/progress/types';
import { GameFrame, type Source } from './GameFrame';
import { loadGame } from './registry';
import type { GameImpl } from './types';

function Inner({ id }: { id: string }) {
  const meta = gameById(id)!;
  const params = useSearchParams();
  const spot = params.get('spot') ?? undefined;
  // every round of a stage game counts towards its stage, wherever it was opened from
  const mode: Mode = 'path';
  const [impl, setImpl] = useState<GameImpl | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadGame(id).then((g) => live && setImpl(g), () => live && setFailed(true));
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

  const counts = meta.stage > 0;

  return (
    <div className="page">
      {spot ? <p className="meta" style={{ marginTop: 0 }}>Drill: {spotLabel(spot)} · <Link href={`/g/${id}${params.get('mode') === 'practice' ? '?mode=practice' : ''}`}>All spots</Link></p> : null}
      {source && impl ? (
        <GameFrame
          key={`${mode}-${spot ?? ''}`}
          meta={meta}
          source={source}
          mode={mode}
          counts={counts}
        />
      ) : (
        <div className="frame"><div className="stage center"><p className="meta">{failed ? 'This game could not be loaded. Check your connection and reload.' : 'Loading game…'}</p></div></div>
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
