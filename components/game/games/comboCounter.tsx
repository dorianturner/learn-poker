'use client';
import { deal, pick, makeCard, RANKS, type Card } from '@/lib/poker/cards';
import { liveCombos } from '@/lib/poker/range';
import { COMBO_KINDS } from '@/content/spots';
import { PCards, cardsText } from '../Cards';
import { NumberAnswer } from '../NumberAnswer';
import type { GameImpl } from '../types';

interface Q { cls: string; label: string; dead: Card[]; answer: number; spot: string }

function randRanks(rand: () => number) {
  const a = Math.floor(rand() * 13);
  let b = Math.floor(rand() * 13);
  while (b === a) b = Math.floor(rand() * 13);
  return [Math.max(a, b), Math.min(a, b)];
}

function count(cls: string, dead: Card[]) {
  if (cls.length === 2 && cls[0] !== cls[1]) return liveCombos(cls + 's', dead) + liveCombos(cls + 'o', dead);
  return liveCombos(cls, dead);
}

const game: GameImpl<Q> = {
  keys: [{ key: '0–9', label: 'Type the combos' }, { key: 'Enter', label: 'Submit' }],
  make({ rand, spot }) {
    const kind = spot?.split(':')[1] ?? pick(COMBO_KINDS.map((k) => k[0]), rand);
    let cls = '', dead: Card[] = [];
    const [hi, lo] = randRanks(rand);
    const withRank = (r: number, n: number, exclude: Card[] = []) => {
      const out: Card[] = [];
      const suits = [0, 1, 2, 3].sort(() => rand() - 0.5);
      for (const s of suits) if (out.length < n && !exclude.includes(makeCard(r, s))) out.push(makeCard(r, s));
      return out;
    };
    if (kind === 'pair' || kind === 'pair-blocked') {
      cls = RANKS[hi] + RANKS[hi];
      const block = kind === 'pair-blocked' ? withRank(hi, 1 + Math.floor(rand() * 2)) : [];
      dead = [...block, ...deal(3 - Math.min(block.length, 2), [...block, ...withRank(hi, 4)], rand)];
    } else if (kind === 'suited' || kind === 'offsuit') {
      cls = RANKS[hi] + RANKS[lo] + (kind === 'suited' ? 's' : 'o');
      const block = rand() < 0.6 ? withRank(rand() < 0.5 ? hi : lo, 1) : [];
      dead = [...block, ...deal(3 - block.length, [...block, ...withRank(hi, 4), ...withRank(lo, 4)], rand)];
    } else if (kind === 'any') {
      cls = RANKS[hi] + RANKS[lo];
      const block = rand() < 0.5 ? withRank(hi, 1) : [];
      dead = [...block, ...deal(3 - block.length, [...block, ...withRank(hi, 4), ...withRank(lo, 4)], rand)];
    } else {
      cls = RANKS[hi] + RANKS[lo];
      const block = [...withRank(hi, 1), ...withRank(lo, 1 + Math.floor(rand() * 2))];
      dead = [...block, ...deal(Math.max(0, 3 - block.length), [...withRank(hi, 4), ...withRank(lo, 4)], rand)].slice(0, 4);
    }
    const label = cls.length === 2 && cls[0] !== cls[1] ? `${cls} (suited and offsuit)` : cls;
    return { cls, label, dead, answer: count(cls, dead), spot: `combo-counter:${kind}` };
  },
  judge(q, a) {
    return {
      spot: q.spot, hand: `${q.label} with ${cardsText(q.dead)} gone`, action: String(a), ok: a === q.answer, evLost: null,
      summary: `${q.label}: ${q.answer} combos left`,
    };
  },
  View({ q, submit, locked }) {
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>How many combos of <span className="mono">{q.label}</span>?</p>
        <PCards cards={q.dead} label="Cards that are gone" />
        <NumberAnswer submit={submit} locked={locked} label="Combos left" />
      </>
    );
  },
};
export default game;
