import { Card, rankOf, suitOf } from './cards';

export const FLOP_CLASSES = ['a-high-dry', 'a-high-wet', 'high-dry', 'high-wet', 'middle', 'low', 'paired', 'monotone'] as const;
export type FlopClass = (typeof FLOP_CLASSES)[number];
export const FLOP_CLASS_LABEL: Record<FlopClass, string> = {
  'a-high-dry': 'A-high dry', 'a-high-wet': 'A-high wet', 'high-dry': 'K–J high dry', 'high-wet': 'K–J high wet',
  middle: 'T–8 high', low: '7-high and lower', paired: 'Paired', monotone: 'Monotone',
};

export const TURN_CLASSES = ['overcard', 'pairs-board', 'flush-completing', 'straightening', 'brick'] as const;
export type TurnClass = (typeof TURN_CLASSES)[number];
export const TURN_CLASS_LABEL: Record<TurnClass, string> = {
  overcard: 'Overcard', 'pairs-board': 'Pairs the board', 'flush-completing': 'Completes a flush draw', straightening: 'Completes straights', brick: 'Brick',
};

/** Can some two-card holding make a straight with these board cards? */
export function straightPossible(board: Card[]): boolean {
  const ranks = new Set(board.map(rankOf));
  if (ranks.has(12)) ranks.add(-1); // wheel ace
  for (let lo = -1; lo <= 8; lo++) {
    let have = 0;
    for (let r = lo; r < lo + 5; r++) if (ranks.has(r)) have++;
    if (have >= 3) return true;
  }
  return false;
}

export function isConnected(flop: Card[]): boolean {
  const rs = [...new Set(flop.map(rankOf))].sort((a, b) => a - b);
  if (rs.length < 3) return false;
  const span = rs[2] - rs[0];
  const wheel = rs.includes(12) ? [-1, ...rs.filter((r) => r !== 12)] : null;
  return span <= 4 || (wheel !== null && wheel[2] - wheel[0] <= 4);
}

export function flopClass(flop: Card[]): FlopClass {
  const suits = flop.map(suitOf);
  if (suits[0] === suits[1] && suits[1] === suits[2]) return 'monotone';
  const ranks = flop.map(rankOf);
  if (new Set(ranks).size < 3) return 'paired';
  const top = Math.max(...ranks);
  const twoTone = new Set(suits).size === 2;
  const wet = twoTone || isConnected(flop);
  if (top === 12) return wet ? 'a-high-wet' : 'a-high-dry';
  if (top >= 9) return wet ? 'high-wet' : 'high-dry';
  if (top >= 6) return 'middle';
  return 'low';
}

export function turnClass(flop: Card[], turn: Card): TurnClass {
  const fs = flop.map(suitOf);
  const sameSuit = fs.filter((s) => s === suitOf(turn)).length;
  if (sameSuit === 2) return 'flush-completing';
  if (flop.some((c) => rankOf(c) === rankOf(turn))) return 'pairs-board';
  // new straights: some 2-card holding makes a straight with 4 cards that could not with 3
  const before = straightsMadeBy(flop), after = straightsMadeBy([...flop, turn]);
  if (after > before) return 'straightening';
  if (rankOf(turn) > Math.max(...flop.map(rankOf))) return 'overcard';
  return 'brick';
}

/** Number of 5-rank straight windows that contain at least 3 board ranks. */
function straightsMadeBy(board: Card[]): number {
  const ranks = new Set(board.map(rankOf));
  if (ranks.has(12)) ranks.add(-1);
  let n = 0;
  for (let lo = -1; lo <= 8; lo++) {
    let have = 0;
    for (let r = lo; r < lo + 5; r++) if (ranks.has(r)) have++;
    if (have >= 3) n++;
  }
  return n;
}
