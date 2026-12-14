'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import { GAMES, gameById, STAGES } from '@/content/curriculum';
import { spotGame, spotLabel, spotsOfGame } from '@/content/spots';
import { unlockedGameIds } from '@/lib/progress/derive';
import { useProgress } from '../ProgressProvider';
import { GameFrame, type Source } from '../game/GameFrame';
import { loadGame } from '../game/registry';

/** Ten decisions: due spots worst first, topped up from the current stage's least-played spots. */
export function TodayView() {
  const { d, ready } = useProgress();
  const meta = gameById('today')!;
  const plan = useMemo(() => {
    const unlocked = unlockedGameIds(d.statuses);
    const due = d.due.map((s) => s.spot).filter((s) => unlocked.has(spotGame(s)));
    const out = due.slice(0, 10);
    if (out.length < 10) {
      const stage = STAGES.find((s) => s.n === d.current)!;
      const pool = stage.games.flatMap((g) => spotsOfGame(g).map((s) => s.id)).filter((s) => !out.includes(s));
      pool.sort((a, b) => (d.spots.get(a)?.n ?? 0) - (d.spots.get(b)?.n ?? 0));
      out.push(...pool.slice(0, 10 - out.length));
    }
    return { spots: out, due: due.length };
  }, [d]);

  const source: Source = useMemo(() => ({
    kind: 'round', size: Math.min(10, plan.spots.length), scoring: 'mixed',
    next: async (i, rand) => {
      for (let k = 0; k < plan.spots.length; k++) {
        const spot = plan.spots[(i + k) % plan.spots.length];
        const game = spotGame(spot);
        const impl = await loadGame(game);
        try {
          const q = await impl.make({ rand, spot, mode: 'path', index: i });
          if (q) return { game, impl, q };
        } catch {
          /* spot without data: try the next */
        }
      }
      return null;
    },
  }), [plan]);

  if (!ready) return <div className="page"><h1>Today</h1></div>;
  return (
    <div className="page">
      <h1>Today</h1>
      <p className="lede">
        {plan.due
          ? `${plan.due} spot${plan.due === 1 ? '' : 's'} due for review, worst first.${plan.due < 10 ? ' The rest of the ten come from your current stage.' : ''}`
          : 'Nothing is due yet, so today’s ten come from your current stage. Spots you miss come back tomorrow; clean ones move out to 3, 7, 14 and 30 days.'}
      </p>
      <GameFrame key={plan.spots.join(',')} meta={meta} source={source} mode="path" counts={false}
        extraIntro={<ul className="list" style={{ textAlign: 'left', maxWidth: 480, width: '100%' }}>{plan.spots.map((s, i) => <li key={i} className="meta" style={{ padding: '4px 0', display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{spotLabel(s)}</span><span className="mono">{d.spots.get(s)?.grade ?? 'new'}</span></li>)}</ul>}
      />
      <p className="meta" style={{ marginTop: 16 }}>Today mixes facts (scored right or wrong) and judgement spots (scored by EV lost). It never changes a gate. <Link href="/practice">Free practice</Link></p>
    </div>
  );
}
void GAMES;
