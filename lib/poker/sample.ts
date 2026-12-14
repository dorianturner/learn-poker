import { ALL_CLASSES, GRID, HandClass, Range, classCombos, combosOf } from './range';
import { Card, pick } from './cards';

/** Pick a hand class with probability proportional to weight × combos. */
export function sampleClass(weights: Range | ((hc: HandClass) => number), rand: () => number): HandClass {
  const w = (hc: HandClass) => (typeof weights === 'function' ? weights(hc) : weights[hc] ?? 0) * classCombos(hc);
  const total = ALL_CLASSES.reduce((a, hc) => a + w(hc), 0);
  let x = rand() * total;
  for (const hc of ALL_CLASSES) {
    x -= w(hc);
    if (x <= 0) return hc;
  }
  return ALL_CLASSES[ALL_CLASSES.length - 1];
}

export const dealClass = (hc: HandClass, rand: () => number, dead: Card[] = []): [Card, Card] => {
  const d = new Set(dead);
  const live = combosOf(hc).filter(([a, b]) => !d.has(a) && !d.has(b));
  return pick(live.length ? live : combosOf(hc), rand);
};

/** Classes on the edge of a range: their frequency differs from a grid neighbour. */
export function edgeClasses(freq: (hc: HandClass) => number): Set<HandClass> {
  const out = new Set<HandClass>();
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 13; j++) {
      const f = freq(GRID[i][j]);
      for (const [di, dj] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a > 12 || b > 12) continue;
        if (Math.abs(freq(GRID[a][b]) - f) > 0.3) out.add(GRID[i][j]);
      }
    }
  return out;
}
