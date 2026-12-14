'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { GAMES, STAGES, gameHref } from '@/content/curriculum';
import { gameBadge } from '@/lib/progress/derive';
import { MISTAKE_EV } from '@/lib/scoring';
import { spotGame, spotLabel } from '@/content/spots';
import { Icon } from '../Icon';
import { useProgress } from '../ProgressProvider';

export function PracticeView() {
  const { d, data, ready } = useProgress();
  const router = useRouter();
  const [stage, setStage] = useState<number | null>(null);
  const [type, setType] = useState<'sprint' | 'round' | null>(null);
  const games = GAMES.filter((g) => g.stage > 0 && (stage === null || g.stage === stage) && (type === null || g.type === type));
  const worst = [...d.spots.values()].filter((s) => s.avgEvLost !== null || s.accuracy !== null).sort((a, b) => (b.avgEvLost ?? (1 - (b.accuracy ?? 1)) * 0.5) - (a.avgEvLost ?? (1 - (a.accuracy ?? 1)) * 0.5))[0];
  const mistakes = data.decisions.filter((x) => x.detail && ((x.evLost ?? 0) >= MISTAKE_EV || x.correct === false)).length;
  const random = () => {
    const g = GAMES.filter((x) => x.stage > 0)[Math.floor(Math.random() * 21)];
    router.push(`${gameHref(g.id)}?mode=practice`);
  };
  return (
    <div className="page">
      <h1>Practice</h1>
      <p className="lede">Any game, any time. Practice rounds feed Progress, the Mistake bank and spaced repetition, but never change gates or stage status.</p>
      <div className="shortcuts">
        <button type="button" className="shortcut" onClick={random}>
          <b>Random game</b><span className="meta">Any of the 21 games</span>
        </button>
        <Link href="/review/mistakes" className="shortcut">
          <b>Mistake bank</b><span className="meta">{ready ? `${mistakes} saved decision${mistakes === 1 ? '' : 's'}` : ' '}</span>
        </Link>
        {worst ? (
          <Link href={`${gameHref(spotGame(worst.spot))}?mode=practice&spot=${encodeURIComponent(worst.spot)}`} className="shortcut">
            <b>Worst spot</b><span className="meta">{spotLabel(worst.spot)} · {worst.grade}</span>
          </Link>
        ) : (
          <div className="shortcut dashed"><b>Worst spot</b><span className="meta">Play a few rounds first</span></div>
        )}
      </div>
      <div className="filters" role="group" aria-label="Filters">
        <button type="button" className={`chip${stage === null ? ' on' : ''}`} onClick={() => setStage(null)}>All stages</button>
        {STAGES.filter((s) => s.games.length).map((s) => (
          <button key={s.n} type="button" className={`chip${stage === s.n ? ' on' : ''}`} onClick={() => setStage(stage === s.n ? null : s.n)}>{s.n} {s.name}</button>
        ))}
        <span style={{ width: 12 }} />
        <button type="button" className={`chip${type === 'sprint' ? ' on' : ''}`} onClick={() => setType(type === 'sprint' ? null : 'sprint')}>Sprints</button>
        <button type="button" className={`chip${type === 'round' ? ' on' : ''}`} onClick={() => setType(type === 'round' ? null : 'round')}>Rounds</button>
        <span className="meta mono" style={{ marginLeft: 'auto' }}>{games.length} games</span>
      </div>
      <div className="cards">
        {games.map((g) => {
          const ahead = ready && g.stage > d.current && d.statuses.get(g.stage) !== 'passed';
          const s = STAGES.find((x) => x.n === g.stage)!;
          return (
            <div key={g.id} className={`card-tile${ahead ? ' ahead' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="meta">Stage {s.n} · {g.type === 'sprint' ? 'Sprint' : 'Round'}</span>
                {ahead ? <span className="tag dashed">Ahead of your path</span> : null}
              </div>
              <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="file-code" />{g.title}</h3>
              <p className="meta" style={{ margin: 0 }}>{g.line}</p>
              <div className="foot">
                <span className="mono">Best: {ready ? gameBadge(g, d.bests.get(g.id)) : '–'}</span>
                <Link href={`${gameHref(g.id)}?mode=practice`} className="btn small primary">Play</Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
