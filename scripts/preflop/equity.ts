// Preflop equity of every hand class against every other (169 x 169), with card
// removal: averages over compatible combo pairs and random five-card boards.
// Writes data/preflop/equity.json. Run: npx tsx scripts/preflop/equity.ts [samples]
import fs from 'node:fs';
import { ALL_CLASSES, combosOf } from '@/lib/poker/range';
import { evaluate } from '@/lib/poker/eval';
import { rng } from '@/lib/poker/cards';

const S = Number(process.argv[2] ?? 4000);
const n = ALL_CLASSES.length;
const eq = new Float64Array(n * n);
const pairs = new Int32Array(n * n);
const rand = rng(12345);
const combos = ALL_CLASSES.map(combosOf);
const t0 = Date.now();
const deck = new Int32Array(52);

for (let i = 0; i < n; i++) {
  for (let j = i; j < n; j++) {
    const compat: [number[], number[]][] = [];
    for (const a of combos[i]) for (const b of combos[j]) if (a[0] !== b[0] && a[0] !== b[1] && a[1] !== b[0] && a[1] !== b[1]) compat.push([a, b]);
    pairs[i * n + j] = pairs[j * n + i] = compat.length;
    if (!compat.length) continue;
    let win = 0;
    for (let s = 0; s < S; s++) {
      const [a, b] = compat[Math.floor(rand() * compat.length)];
      // deal 5 board cards from the 48 remaining
      let m = 0;
      for (let c = 0; c < 52; c++) if (c !== a[0] && c !== a[1] && c !== b[0] && c !== b[1]) deck[m++] = c;
      for (let k = 0; k < 5; k++) {
        const r = k + Math.floor(rand() * (m - k));
        const t = deck[k]; deck[k] = deck[r]; deck[r] = t;
      }
      const board = [deck[0], deck[1], deck[2], deck[3], deck[4]];
      const va = evaluate([a[0], a[1], ...board]);
      const vb = evaluate([b[0], b[1], ...board]);
      win += va > vb ? 1 : va === vb ? 0.5 : 0;
    }
    const e = win / S;
    eq[i * n + j] = e;
    eq[j * n + i] = i === j ? 0.5 : 1 - e;
    if (i === j) eq[i * n + j] = 0.5;
  }
  if (i % 20 === 0) console.log(`${i}/${n} rows, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
fs.writeFileSync(
  'data/preflop/equity.json',
  JSON.stringify({
    note: `Preflop all-in equity, class vs class, ${S} sampled boards per pair (std error about ${(50 / Math.sqrt(S)).toFixed(1)}%). pairs = compatible combo pairs.`,
    classes: ALL_CLASSES,
    eq: Array.from(eq, (x) => Math.round(x * 10000) / 10000),
    pairs: Array.from(pairs),
  }),
);
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
