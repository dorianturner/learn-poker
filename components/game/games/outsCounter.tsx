'use client';
import { deal, pick, suitOf, rankOf, type Card } from '@/lib/poker/cards';
import { outsAgainst, evaluate, categoryOf, describe } from '@/lib/poker/eval';
import { OUTS_KINDS } from '@/content/spots';
import { PCards, cardsText } from '../Cards';
import { NumberAnswer } from '../NumberAnswer';
import type { GameImpl } from '../types';

interface Q { hero: Card[]; villain: Card[]; flop: Card[]; outs: number; kind: string; spot: string }

function classify(hero: Card[], flop: Card[], outs: Card[]): string {
  const heroNow = categoryOf(evaluate([...hero, ...flop]));
  let flush = 0, straight = 0;
  for (const c of outs) {
    const cat = categoryOf(evaluate([...hero, ...flop, c]));
    if (cat === 5 || cat === 8) flush++;
    else if (cat === 4) straight++;
  }
  if (flush >= 7 && straight >= 3) return 'combo';
  if (flush >= 7) return 'flush';
  if (straight >= 3) return 'straight';
  if (heroNow >= 1) return 'made';
  return 'overcards';
}

const game: GameImpl<Q> = {
  keys: [{ key: '0–9', label: 'Type the outs' }, { key: 'Enter', label: 'Submit' }],
  make({ rand, spot }) {
    const target = spot?.split(':')[1] ?? pick(OUTS_KINDS.map((k) => k[0]), rand);
    let fallback: Q | null = null;
    for (let i = 0; i < 4000; i++) {
      const cs = deal(7, [], rand);
      const hero = cs.slice(0, 2), villain = cs.slice(2, 4), flop = cs.slice(4, 7);
      const r = outsAgainst(hero, villain, flop);
      if (r.currentlyAhead || r.outs.length < 2 || r.outs.length > 21) continue;
      // keep it readable: villain holds at least a pair
      if (categoryOf(evaluate([...villain, ...flop])) < 1) continue;
      const kind = classify(hero, flop, r.outs);
      const q = { hero, villain, flop, outs: r.outs.length, kind, spot: `outs-counter:${kind}` };
      if (kind === target) return q;
      fallback ??= q;
    }
    return fallback!;
  },
  judge(q, a) {
    const r = outsAgainst(q.hero, q.villain, q.flop);
    const bySuit = r.outs.filter((c) => q.hero.some((h) => suitOf(h) === suitOf(c))).length;
    void bySuit;
    const list = r.outs.map((c) => cardsText([c])).join(' ');
    return {
      spot: q.spot, hand: `${cardsText(q.hero)} vs ${cardsText(q.villain)} on ${cardsText(q.flop)}`, action: String(a),
      ok: a === q.outs, evLost: null,
      summary: `${q.outs} outs vs ${describe(evaluate([...q.villain, ...q.flop])).toLowerCase()}: ${list}`,
    };
  },
  View({ q, submit, locked }) {
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 32, flexWrap: 'wrap' }}>
          <PCards cards={q.hero} label="You" />
          <PCards cards={q.villain} label="Villain" />
        </div>
        <PCards cards={q.flop} label="Flop" />
        <NumberAnswer submit={submit} locked={locked} label="Clean outs on the turn" />
      </>
    );
  },
};
void rankOf;
export default game;
