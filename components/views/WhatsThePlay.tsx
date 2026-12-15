'use client';
import { SESSION_SIZE } from '@/lib/progress/derive';
import Link from 'next/link';
import { useMemo } from 'react';
import { gameById, stageHref, type GameId } from '@/content/curriculum';
import { useProgress } from '../ProgressProvider';
import { GameFrame, type Source } from '../game/GameFrame';
import { loadGame } from '../game/registry';

/** Decision games a real hand can come from, in street order. Quizzes are left out, and so are games not playable yet. */
const PLAY_GAMES: GameId[] = [
  'open-or-fold', 'defend-or-fold', '3bet-ladder',
  'btn-vs-bb-flop', 'bb-vs-cbet',
  'barrel-or-give-up', 'river-bluff-or-check', 'bluff-catcher',
  '3bet-pot-flop', 'exploit-mode',
  'hu-preflop', 'hu-cbet', 'hu-defend',
];
export const PLAY_POOL: string[] = PLAY_GAMES.filter((g) => gameById(g));

/** Ten real hands drawn from every stage; later stages a little more often. */
export function WhatsThePlayView() {
  const { d, ready } = useProgress();
  const meta = gameById('whats-the-play')!;
  const pool = useMemo(() => PLAY_POOL.map((g) => ({ g, w: Math.min(gameById(g)!.stage, 3) })), []);

  const source: Source = useMemo(() => ({
    size: SESSION_SIZE, scoring: 'mixed',
    next: async (index, rand) => {
      const total = pool.reduce((a, p) => a + p.w, 0);
      for (let attempt = 0; attempt < 8; attempt++) {
        let x = rand() * total;
        const game = (pool.find((p) => (x -= p.w) <= 0) ?? pool[pool.length - 1]).g;
        const impl = await loadGame(game);
        try {
          const q = await impl.make({ rand, mode: 'practice', index });
          if (q) return { game, impl, q };
        } catch {
          /* no data for this game yet: try another */
        }
      }
      return null;
    },
  }), [pool]);

  if (!ready) return <div className="page"><h1>{meta.title}</h1></div>;
  return (
    <div className="page">
      <GameFrame key={pool.map((p) => p.g).join(',')} meta={meta} source={source} mode="practice" counts={false} />
    </div>
  );
}
