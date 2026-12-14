'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { gameById, stageByN } from '@/content/curriculum';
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
  const [roundKey, setRoundKey] = useState(0);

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
  const stage = stageByN(meta.stage);
  const gatePassed = d.gates.find((g) => g.gate === meta.stage)?.passed;

  return (
    <div className="page">
      <div className="game-head">
        <div>
          <p className="meta" style={{ margin: 0 }}>
            {stage ? `Stage ${stage.n} · ${stage.name} · ` : ''}
            {meta.type === 'sprint' ? `Sprint, ${meta.seconds}s` : `Round, ${impl?.roundSize ?? 10} ${meta.id === 'paint-the-range' ? 'ranges' : 'decisions'}`}
            {spot ? ` · Drill: ${spotLabel(spot)}` : ''}
          </p>
        </div>
        <div className="toggle" role="group" aria-label="Mode">
          <button type="button" className={mode === 'path' ? 'on' : ''} aria-pressed={mode === 'path'} onClick={() => { if (!locked) { setMode('path'); setRoundKey((k) => k + 1); } }} disabled={locked} title={locked ? 'This stage is locked' : undefined}>
            Learning path
          </button>
          <button type="button" className={mode === 'practice' ? 'on' : ''} aria-pressed={mode === 'practice'} onClick={() => { setMode('practice'); setRoundKey((k) => k + 1); }}>
            Practice
          </button>
        </div>
      </div>
      {locked ? (
        <div className="notice">
          <b>Locked stage.</b> {stage?.unlockedBy?.text} You can play in Practice; the round will not count towards the gate.
        </div>
      ) : null}
      <p className="meta" style={{ marginTop: 0 }}>
        {counts
          ? `Counts towards Gate ${meta.stage}${gatePassed ? ' (already passed)' : ''}. Target: ${meta.target.kind === 'grade' ? `grade ${meta.target.value} or better` : meta.target.kind === 'pct' ? `${meta.target.value}% or more` : `${meta.target.value} points`}.`
          : 'Practice: feeds Progress, the Mistake bank and spaced repetition, but never changes gates or stage status.'}
        {spot ? <> · <Link href={`/g/${id}${mode === 'practice' ? '?mode=practice' : ''}`}>Clear drill filter</Link></> : null}
      </p>
      {source && impl ? (
        <GameFrame
          key={`${roundKey}-${mode}-${spot ?? ''}`}
          meta={meta}
          source={source}
          mode={mode}
          counts={counts}
          extraIntro={
            <div className="btn-row" style={{ justifyContent: 'center' }}>
              {impl.keys.map((k) => (
                <span key={k.key} className="meta">
                  <kbd>{k.key}</kbd> {k.label}
                </span>
              ))}
            </div>
          }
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
