// 169 hand classes, combos and range strings in the postflop-solver format:
// "AA,KK:0.5,AKs,AQs-ATs,22+,K9s+,A5s-A2s:0.5". Weights are frequencies 0..1.
import { Card, RANKS, makeCard, rankOf, suitOf } from './cards';

export type HandClass = string; // "AA", "AKs", "AKo"
export type Range = Record<HandClass, number>; // class -> frequency

/** All 169 classes in grid order: row i, col j (i, j = 0 is ace). Above diagonal suited. */
export const GRID: HandClass[][] = (() => {
  const g: HandClass[][] = [];
  for (let i = 0; i < 13; i++) {
    const row: HandClass[] = [];
    for (let j = 0; j < 13; j++) {
      const ri = 12 - i, rj = 12 - j;
      if (i === j) row.push(RANKS[ri] + RANKS[ri]);
      else if (i < j) row.push(RANKS[ri] + RANKS[rj] + 's');
      else row.push(RANKS[rj] + RANKS[ri] + 'o');
    }
    g.push(row);
  }
  return g;
})();

export const ALL_CLASSES: HandClass[] = GRID.flat();

export function classCombos(hc: HandClass): number {
  return hc.length === 2 ? 6 : hc[2] === 's' ? 4 : 12;
}

/** Every concrete two-card combo of a class, as [high, low] card pairs. */
export function combosOf(hc: HandClass): [Card, Card][] {
  const r1 = RANKS.indexOf(hc[0]), r2 = RANKS.indexOf(hc[1]);
  const out: [Card, Card][] = [];
  if (r1 === r2) {
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) out.push([makeCard(r1, b), makeCard(r1, a)]);
  } else if (hc[2] === 's') {
    for (let s = 0; s < 4; s++) out.push([makeCard(r1, s), makeCard(r2, s)]);
  } else {
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) out.push([makeCard(r1, a), makeCard(r2, b)]);
  }
  return out;
}

export function classOf(c1: Card, c2: Card): HandClass {
  const r1 = rankOf(c1), r2 = rankOf(c2);
  const hi = Math.max(r1, r2), lo = Math.min(r1, r2);
  if (hi === lo) return RANKS[hi] + RANKS[hi];
  return RANKS[hi] + RANKS[lo] + (suitOf(c1) === suitOf(c2) ? 's' : 'o');
}

function expandToken(tok: string): HandClass[] {
  const t = tok.trim();
  const rr = (ch: string) => {
    const r = RANKS.indexOf(ch.toUpperCase());
    if (r < 0) throw new Error(`Bad rank in ${tok}`);
    return r;
  };
  const one = (s: string) => {
    const a = rr(s[0]), b = rr(s[1]);
    if (a === b) return { a, b, kind: 'p' as const };
    const k = s[2];
    if (k !== 's' && k !== 'o') throw new Error(`Need s/o in ${tok}`);
    return { a: Math.max(a, b), b: Math.min(a, b), kind: k as 's' | 'o' };
  };
  const name = (a: number, b: number, kind: 'p' | 's' | 'o') =>
    kind === 'p' ? RANKS[a] + RANKS[a] : RANKS[a] + RANKS[b] + kind;

  if (t.endsWith('+')) {
    const h = one(t.slice(0, -1));
    const out: HandClass[] = [];
    if (h.kind === 'p') for (let r = h.a; r <= 12; r++) out.push(name(r, r, 'p'));
    else for (let r = h.b; r < h.a; r++) out.push(name(h.a, r, h.kind));
    return out;
  }
  if (t.includes('-')) {
    const [x, y] = t.split('-').map(one);
    const out: HandClass[] = [];
    if (x.kind === 'p' && y.kind === 'p') {
      for (let r = Math.min(x.a, y.a); r <= Math.max(x.a, y.a); r++) out.push(name(r, r, 'p'));
    } else {
      if (x.a !== y.a || x.kind !== y.kind) throw new Error(`Bad span ${tok}`);
      for (let r = Math.min(x.b, y.b); r <= Math.max(x.b, y.b); r++) out.push(name(x.a, r, x.kind));
    }
    return out;
  }
  const h = one(t);
  return [name(h.a, h.b, h.kind)];
}

export function parseRange(s: string): Range {
  const out: Range = {};
  if (!s.trim()) return out;
  for (const part of s.split(',')) {
    if (!part.trim()) continue;
    const [tok, w] = part.split(':');
    const weight = w === undefined ? 1 : Number(w);
    if (!(weight >= 0 && weight <= 1)) throw new Error(`Bad weight in ${part}`);
    for (const hc of expandToken(tok)) {
      if (hc in out) throw new Error(`Duplicate ${hc} in range`);
      out[hc] = weight;
    }
  }
  return out;
}

/** Serialise a range class-by-class (always valid for postflop-solver). */
export function rangeToString(r: Range): string {
  return ALL_CLASSES.filter((hc) => (r[hc] ?? 0) > 0.0001)
    .map((hc) => (r[hc] >= 0.9999 ? hc : `${hc}:${+r[hc].toFixed(3)}`))
    .join(',');
}

/** Share of all 1326 combos in the range. */
export function rangePercent(r: Range): number {
  let n = 0;
  for (const hc of ALL_CLASSES) n += (r[hc] ?? 0) * classCombos(hc);
  return n / 1326;
}

/** Number of combos of a class left after removing dead cards. */
export function liveCombos(hc: HandClass, dead: Card[]): number {
  const d = new Set(dead);
  return combosOf(hc).filter(([a, b]) => !d.has(a) && !d.has(b)).length;
}
