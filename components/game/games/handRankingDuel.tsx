'use client';
import { deal, pick, type Card } from '@/lib/poker/cards';
import { evaluate, describe, categoryOf } from '@/lib/poker/eval';
import { HRD_CATS } from '@/content/spots';
import { ActionBar } from '../ActionBar';
import { PCards, cardsText } from '../Cards';
import type { GameImpl } from '../types';

interface Q { a: Card[]; b: Card[]; board: Card[]; spot: string }

const catKey = (v: number) => ['high-card', 'pair', 'two-pair', 'trips', 'straight', 'flush', 'full-house', 'full-house', 'full-house'][categoryOf(v)];

function make({ rand, spot }: { rand: () => number; spot?: string }): Q {
  const target = spot?.split(':')[1] ?? pick(HRD_CATS.map((c) => c[0]), rand);
  for (let i = 0; i < 5000; i++) {
    const cs = deal(9, [], rand);
    const a = cs.slice(0, 2), b = cs.slice(2, 4), board = cs.slice(4, 9);
    const va = evaluate([...a, ...board]), vb = evaluate([...b, ...board]);
    const key = va === vb ? 'split' : catKey(Math.max(va, vb));
    if (key === target || (i > 4000 && key !== 'split')) return { a, b, board, spot: `hand-ranking-duel:${key}` };
  }
  const cs = deal(9, [], rand);
  return { a: cs.slice(0, 2), b: cs.slice(2, 4), board: cs.slice(4), spot: 'hand-ranking-duel:high-card' };
}

const game: GameImpl<Q> = {
  keys: [{ key: '1', label: 'Hand A' }, { key: '2', label: 'Hand B' }, { key: '3', label: 'Split' }],
  make,
  judge(q, ans) {
    const va = evaluate([...q.a, ...q.board]), vb = evaluate([...q.b, ...q.board]);
    const right = va > vb ? 'A' : vb > va ? 'B' : 'Split';
    const ok = ans === right;
    const text = right === 'Split' ? `Split: both play ${describe(va)}` : right === 'A' ? `A wins: ${describe(va)} beats ${describe(vb)}` : `B wins: ${describe(vb)} beats ${describe(va)}`;
    return { spot: q.spot, hand: `${cardsText(q.a)} vs ${cardsText(q.b)} on ${cardsText(q.board)}`, action: String(ans), ok, evLost: null, summary: text };
  },
  View({ q, submit, locked }) {
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 32, flexWrap: 'wrap' }}>
          <PCards cards={q.a} label="Hand A" />
          <PCards cards={q.b} label="Hand B" />
        </div>
        <PCards cards={q.board} label="Board" />
        <ActionBar
          enabled={!locked}
          actions={[
            { label: 'Hand A', key: '1', alt: ['A'], onPress: () => submit('A') },
            { label: 'Hand B', key: '2', alt: ['B'], onPress: () => submit('B') },
            { label: 'Split', key: '3', alt: ['S'], onPress: () => submit('Split') },
          ]}
        />
      </>
    );
  },
};
export default game;
