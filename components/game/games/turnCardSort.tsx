'use client';
import { pick, parseCards } from '@/lib/poker/cards';
import { turnClass, TURN_CLASS_LABEL } from '@/lib/poker/texture';
import { loadManifest, type Manifest } from '@/lib/solutions';
import { ActionBar } from '../ActionBar';
import { PCards, cardsText } from '../Cards';
import type { GameImpl } from '../types';

interface Q { flop: string; turn: string; freq: number; avg: number; good: boolean; spot: string }
let man: Manifest | null = null;

const game: GameImpl<Q> = {
  keys: [{ key: 'G / 1', label: 'Good barrel card' }, { key: 'B / 2', label: 'Bad barrel card' }],
  async make({ rand, spot }) {
    man ??= await loadManifest();
    const fl = man?.flops.filter((f) => f.turnSort) ?? [];
    if (!fl.length) return null as never;
    for (let i = 0; i < 50; i++) {
      const f = pick(fl, rand);
      const ts = f.turnSort!;
      const clear = ts.cards.filter(([, x]) => Math.abs(x - ts.avg) >= 0.06);
      let cands = clear;
      if (spot) cands = clear.filter(([c]) => `turn-card-sort:${turnClass(parseCards(f.flop), parseCards(c)[0])}` === spot);
      if (!cands.length) continue;
      const [c, x] = pick(cands, rand);
      return { flop: f.flop, turn: c, freq: x, avg: ts.avg, good: x > ts.avg, spot: `turn-card-sort:${turnClass(parseCards(f.flop), parseCards(c)[0])}` };
    }
    return null as never;
  },
  judge(q, a) {
    const cls = q.spot.split(':')[1] as keyof typeof TURN_CLASS_LABEL;
    return {
      spot: q.spot, hand: `${cardsText(parseCards(q.flop))} → ${cardsText([q.turn])}`, action: a === 'good' ? 'Good' : 'Bad',
      ok: (a === 'good') === q.good, evLost: null,
      summary: `${q.good ? 'Good' : 'Bad'}: BTN barrels ${Math.round(q.freq * 100)}% on the ${cardsText([q.turn])} vs ${Math.round(q.avg * 100)}% on an average turn (${TURN_CLASS_LABEL[cls].toLowerCase()})`,
    };
  },
  View({ q, submit, locked }) {
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>BTN vs BB. You bet 33% on the flop and got called. Good or bad card to keep betting?</p>
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
          <PCards cards={parseCards(q.flop)} label="Flop" />
          <PCards cards={[q.turn]} label="Turn" />
        </div>
        <ActionBar enabled={!locked} actions={[
          { label: 'Good', key: 'G', alt: ['1'], onPress: () => submit('good') },
          { label: 'Bad', key: 'B', alt: ['2'], onPress: () => submit('bad') },
        ]} />
      </>
    );
  },
};
export default game;
