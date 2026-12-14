// Cards are integers 0..51: card = rank * 4 + suit (postflop-solver uses the same layout).
// rank 0 = deuce … 12 = ace; suit 0 = clubs, 1 = diamonds, 2 = hearts, 3 = spades.
export type Card = number;

export const RANKS = '23456789TJQKA';
export const SUITS = 'cdhs';
export const SUIT_SYMBOLS = ['♣', '♦', '♥', '♠'];
export const SUIT_NAMES = ['clubs', 'diamonds', 'hearts', 'spades'];

export const rankOf = (c: Card) => c >> 2;
export const suitOf = (c: Card) => c & 3;
export const makeCard = (rank: number, suit: number): Card => rank * 4 + suit;

export function parseCard(s: string): Card {
  const r = RANKS.indexOf(s[0].toUpperCase());
  const u = SUITS.indexOf(s[1].toLowerCase());
  if (r < 0 || u < 0 || s.length !== 2) throw new Error(`Bad card: ${s}`);
  return makeCard(r, u);
}

export function parseCards(s: string): Card[] {
  const t = s.replace(/[\s,]/g, '');
  if (t.length % 2) throw new Error(`Bad cards: ${s}`);
  const out: Card[] = [];
  for (let i = 0; i < t.length; i += 2) out.push(parseCard(t.slice(i, i + 2)));
  return out;
}

export const cardStr = (c: Card) => RANKS[rankOf(c)] + SUITS[suitOf(c)];
export const cardsStr = (cs: Card[]) => cs.map(cardStr).join('');
export const rankChar = (r: number) => RANKS[r];

export function fullDeck(): Card[] {
  return Array.from({ length: 52 }, (_, i) => i);
}

/** Small seeded PRNG (mulberry32) so games and tests can be reproducible. */
export function rng(seed = Date.now() >>> 0): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function deal(n: number, exclude: Card[] = [], rand: () => number = Math.random): Card[] {
  const ex = new Set(exclude);
  const deck = fullDeck().filter((c) => !ex.has(c));
  return shuffle(deck, rand).slice(0, n);
}

export const pick = <T>(arr: readonly T[], rand: () => number = Math.random): T =>
  arr[Math.floor(rand() * arr.length)];

/** Text form like "A♠ K♦" for lists and feedback lines. */
export function cardText(c: Card | string) {
  const card = typeof c === 'string' ? parseCard(c) : c;
  return `${RANKS[rankOf(card)]}${SUIT_SYMBOLS[suitOf(card)]}`;
}
export const cardsText = (cs: (Card | string)[]) => cs.map(cardText).join(' ');
