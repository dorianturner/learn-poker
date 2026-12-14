// Seven-card hand evaluator. Returns a number where higher is better; equal
// numbers tie. value = category * 16^5 + five tiebreak ranks (base 16).
import { Card, RANKS, rankOf, suitOf } from './cards';

export const CATEGORY = ['High card', 'One pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'] as const;
export type Category = (typeof CATEGORY)[number];

const B = 16;
const pack = (cat: number, ks: number[]) => {
  let v = cat;
  for (let i = 0; i < 5; i++) v = v * B + (ks[i] ?? 0);
  return v;
};

/** Highest straight top rank in a 13-bit rank mask, or -1. Handles the wheel. */
function straightTop(mask: number): number {
  for (let top = 12; top >= 4; top--) {
    const need = 0b11111 << (top - 4);
    if ((mask & need) === need) return top;
  }
  // wheel: A-2-3-4-5
  if ((mask & 0b1000000001111) === 0b1000000001111) return 3;
  return -1;
}

export function evaluate(cards: Card[]): number {
  const counts = new Array(13).fill(0);
  const suitMasks = [0, 0, 0, 0];
  const suitCounts = [0, 0, 0, 0];
  let mask = 0;
  for (const c of cards) {
    const r = rankOf(c), s = suitOf(c);
    counts[r]++;
    suitMasks[s] |= 1 << r;
    suitCounts[s]++;
    mask |= 1 << r;
  }
  // flushes
  for (let s = 0; s < 4; s++) {
    if (suitCounts[s] >= 5) {
      const sf = straightTop(suitMasks[s]);
      if (sf >= 0) return pack(8, [sf]);
      const ks: number[] = [];
      for (let r = 12; r >= 0 && ks.length < 5; r--) if (suitMasks[s] & (1 << r)) ks.push(r);
      // a flush can still lose to quads / full house: check those first
      const q = quadsOrBoat(counts);
      if (q !== null) return q;
      return pack(5, ks);
    }
  }
  const q = quadsOrBoat(counts);
  if (q !== null) return q;
  const st = straightTop(mask);
  if (st >= 0) return pack(4, [st]);
  const trips: number[] = [], pairs: number[] = [], singles: number[] = [];
  for (let r = 12; r >= 0; r--) {
    if (counts[r] === 3) trips.push(r);
    else if (counts[r] === 2) pairs.push(r);
    else if (counts[r] === 1) singles.push(r);
  }
  if (trips.length) {
    const kick = [...trips.slice(1), ...pairs, ...singles].sort((a, b) => b - a);
    return pack(3, [trips[0], kick[0], kick[1]]);
  }
  if (pairs.length >= 2) {
    const kick = [...pairs.slice(2), ...singles].sort((a, b) => b - a);
    return pack(2, [pairs[0], pairs[1], kick[0]]);
  }
  if (pairs.length === 1) return pack(1, [pairs[0], singles[0], singles[1], singles[2]]);
  return pack(0, singles.slice(0, 5));
}

function quadsOrBoat(counts: number[]): number | null {
  let quad = -1, trip1 = -1, trip2 = -1, pair = -1;
  for (let r = 12; r >= 0; r--) {
    if (counts[r] === 4 && quad < 0) quad = r;
    else if (counts[r] === 3) {
      if (trip1 < 0) trip1 = r;
      else if (trip2 < 0) trip2 = r;
    } else if (counts[r] === 2 && pair < 0) pair = r;
  }
  if (quad >= 0) {
    let k = -1;
    for (let r = 12; r >= 0; r--) if (r !== quad && counts[r] > 0) { k = r; break; }
    return pack(7, [quad, k]);
  }
  if (trip1 >= 0 && (trip2 >= 0 || pair >= 0)) return pack(6, [trip1, Math.max(trip2, pair)]);
  return null;
}

export const categoryOf = (v: number) => Math.floor(v / B ** 5);
export const categoryName = (v: number): Category => CATEGORY[categoryOf(v)];

/** Plain-English name, e.g. "Two pair, kings and eights". */
export function describe(v: number): string {
  const cat = categoryOf(v);
  const ks: number[] = [];
  let x = v;
  for (let i = 0; i < 5; i++) {
    ks.unshift(x % B);
    x = Math.floor(x / B);
  }
  const n = (r: number) => ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'][r];
  const one = (r: number) => ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'][r];
  switch (cat) {
    case 8: return ks[0] === 12 ? 'Royal flush' : `Straight flush, ${one(ks[0])} high`;
    case 7: return `Four ${n(ks[0])}`;
    case 6: return `Full house, ${n(ks[0])} full of ${n(ks[1])}`;
    case 5: return `Flush, ${one(ks[0])} high`;
    case 4: return `Straight, ${one(ks[0])} high`;
    case 3: return `Three ${n(ks[0])}`;
    case 2: return `Two pair, ${n(ks[0])} and ${n(ks[1])}, ${one(ks[2])} kicker`;
    case 1: return `Pair of ${n(ks[0])}, ${RANKS[ks[1]]}-${RANKS[ks[2]]}-${RANKS[ks[3]]} kickers`;
    default: return `${one(ks[0])[0].toUpperCase()}${one(ks[0]).slice(1)} high`;
  }
}

/** Compare two holdings on a board: 1 if a wins, -1 if b wins, 0 split. */
export function compare(a: Card[], b: Card[], board: Card[]): number {
  const va = evaluate([...a, ...board]), vb = evaluate([...b, ...board]);
  return va > vb ? 1 : va < vb ? -1 : 0;
}

/** Cards that, dealt next, make hero strictly best against villain. */
export function outsAgainst(hero: Card[], villain: Card[], board: Card[]): { outs: Card[]; currentlyAhead: boolean } {
  const dead = new Set([...hero, ...villain, ...board]);
  const now = compare(hero, villain, board);
  const outs: Card[] = [];
  for (let c = 0; c < 52; c++) {
    if (dead.has(c)) continue;
    if (compare(hero, villain, [...board, c]) > 0) outs.push(c);
  }
  return { outs, currentlyAhead: now > 0 };
}

/** Exact equity of hero vs villain hand with the board run out to 5 cards. */
export function equityVsHand(hero: Card[], villain: Card[], board: Card[]): number {
  const dead = new Set([...hero, ...villain, ...board]);
  const deck = Array.from({ length: 52 }, (_, i) => i).filter((c) => !dead.has(c));
  const need = 5 - board.length;
  let win = 0, total = 0;
  const rec = (start: number, acc: Card[]) => {
    if (acc.length === need) {
      const r = compare(hero, villain, [...board, ...acc]);
      win += r > 0 ? 1 : r === 0 ? 0.5 : 0;
      total++;
      return;
    }
    for (let i = start; i < deck.length; i++) rec(i + 1, [...acc, deck[i]]);
  };
  rec(0, []);
  return total ? win / total : 0;
}
