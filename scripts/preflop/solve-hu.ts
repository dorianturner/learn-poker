// Heads-up preflop solver (CFR+ with linear averaging), same equity-realisation
// model as the 6-max solver (scripts/preflop/solve.ts).
//
// Game: 2 players, 100bb, blinds 0.5/1, no rake, no ante. The small blind is the
// button: it acts first preflop and last on every later street (in position).
//   SB: fold, limp (complete to 1bb) or raise to 2.5bb.
//   Every player who can raise can also shove all-in for 100bb instead; the
//   other player then folds or calls.
//   After a limp, BB checks or raises to 4bb; SB folds, calls or 3-bets to 10bb;
//   BB folds, calls or shoves; SB folds or calls.
//   After a raise, BB folds, calls or 3-bets to 10bb; SB folds, calls or 4-bets to
//   22bb; BB folds, calls or shoves; SB folds or calls.
// Pots that see a flop are not played out: each player's share is their equity
// times a realisation factor (BB, out of position, realises 0.85 / 0.9 / 0.95 of
// the button's rate in single-raised / 3-bet / 4-bet pots).
//
// Writes data/preflop/hu-charts.json and data/preflop/hu-ev.json (EV per action).
// Run: npx tsx scripts/preflop/solve-hu.ts [iterations]
import fs from 'node:fs';
import { classCombos } from '@/lib/poker/range';

const ITER = Number(process.argv[2] ?? 3000);
const STACK = 100;
const SB = 0, BB = 1;
type PotType = 'srp' | '3bp' | '4bp' | 'allin';
const OOP_R: Record<PotType, number> = { srp: 0.85, '3bp': 0.9, '4bp': 0.95, allin: 1 };
const G = 0.4, L = 0.5;

const E = JSON.parse(fs.readFileSync('data/preflop/equity.json', 'utf8')) as { classes: string[]; eq: number[]; pairs: number[] };
const CL = E.classes;
const n = CL.length;
const EQ = Float64Array.from(E.eq);
const combos = CL.map(classCombos);
const prior = Float64Array.from(combos, (c) => c / 1326);
const COND = new Float64Array(n * n);
for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) COND[i * n + j] = E.pairs[i * n + j] / (combos[i] * 1225);

const RANKS = '23456789TJQKA';
function playability(hc: string) {
  const a = RANKS.indexOf(hc[0]), b = RANKS.indexOf(hc[1]);
  if (a === b) return 0.2;
  let p = hc[2] === 's' ? 0.5 : 0;
  const gap = a - b - 1;
  p += gap === 0 ? 0.3 : gap === 1 ? 0.2 : gap === 2 ? 0.1 : 0;
  if (b >= RANKS.indexOf('T')) p += 0.1;
  if (a === 12 && b <= 3) p += 0.05;
  return p;
}
const PLAY = Float64Array.from(CL, playability);
{
  const mean = PLAY.reduce((s, x, i) => s + x * prior[i], 0);
  for (let i = 0; i < n; i++) PLAY[i] -= mean;
}

/** Pot share of the BB (out of position) hand i against the SB hand j. */
const SHARE: Record<PotType, Float64Array> = { srp: new Float64Array(n * n), '3bp': new Float64Array(n * n), '4bp': new Float64Array(n * n), allin: new Float64Array(n * n) };
for (const t of Object.keys(SHARE) as PotType[])
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const eo = EQ[i * n + j], ei = 1 - eo;
      if (t === 'allin') { SHARE[t][i * n + j] = eo; continue; }
      const ro = OOP_R[t] * (1 + G * (eo - 0.5)) * (1 + L * PLAY[i]);
      const rip = (1 + G * (ei - 0.5)) * (1 + L * PLAY[j]);
      SHARE[t][i * n + j] = (eo * ro) / (eo * ro + ei * rip || 1);
    }

// ---------- tree ----------
type Term = { kind: 'term'; invest: [number, number]; winner?: number; pot?: PotType };
type Act = { kind: 'act'; id: string; player: number; invest: [number, number]; labels: string[]; children: Node[]; regret: Float64Array; avg: Float64Array; sigma: Float64Array };
type Node = Term | Act;
const acts: Act[] = [];
function act(id: string, player: number, invest: [number, number], entries: [string, Node][]): Act {
  const k = entries.length;
  const a: Act = { kind: 'act', id, player, invest, labels: entries.map((e) => e[0]), children: entries.map((e) => e[1]), regret: new Float64Array(k * n), avg: new Float64Array(k * n), sigma: new Float64Array(k * n).fill(1 / k) };
  acts.push(a);
  return a;
}
const fold = (invest: [number, number], winner: number): Term => ({ kind: 'term', invest, winner });
const show = (x: number, pot: PotType): Term => ({ kind: 'term', invest: [x, x], pot });
/** A shove for 100bb: the other player, who has `has` in, folds or calls. */
const jam = (id: string, caller: number, has: number): Act =>
  act(id, caller, caller === SB ? [has, STACK] : [STACK, has], [['fold', fold(caller === SB ? [has, STACK] : [STACK, has], caller === SB ? BB : SB)], ['call', show(STACK, 'allin')]]);

const ROOT = act('sb:open', SB, [0.5, 1], [
  ['fold', fold([0.5, 1], BB)],
  ['limp', act('bb:vs-limp', BB, [1, 1], [
    ['check', show(1, 'srp')],
    ['allin', jam('sb:vs-limp-shove', SB, 1)],
    ['raise', act('sb:vs-iso', SB, [1, 4], [
      ['fold', fold([1, 4], BB)],
      ['call', show(4, 'srp')],
      ['allin', jam('bb:vs-iso-shove', BB, 4)],
      ['3bet', act('bb:vs-limp-3bet', BB, [10, 4], [
        ['fold', fold([10, 4], SB)],
        ['call', show(10, '3bp')],
        ['allin', act('sb:vs-limp-jam', SB, [10, STACK], [['fold', fold([10, STACK], BB)], ['call', show(STACK, 'allin')]])],
      ])],
    ])],
  ])],
  ['raise', act('bb:vs-open', BB, [2.5, 1], [
    ['fold', fold([2.5, 1], SB)],
    ['call', show(2.5, 'srp')],
    ['allin', jam('sb:vs-3bet-shove', SB, 2.5)],
    ['3bet', act('sb:vs-3bet', SB, [2.5, 10], [
      ['fold', fold([2.5, 10], BB)],
      ['call', show(10, '3bp')],
      ['allin', jam('bb:vs-4bet-shove', BB, 10)],
      ['4bet', act('bb:vs-4bet', BB, [22, 10], [
        ['fold', fold([22, 10], SB)],
        ['call', show(22, '4bp')],
        ['5bet', act('sb:vs-5bet', SB, [22, STACK], [['fold', fold([22, STACK], BB)], ['call', show(STACK, 'allin')]])],
      ])],
    ])],
  ])],
  ['allin', jam('bb:vs-open-shove', BB, 1)],
]);

// ---------- values ----------
type Pair = [Float64Array, Float64Array];
const mass = (r: Float64Array) => { let s = 0; for (let i = 0; i < n; i++) s += prior[i] * r[i]; return s; };

function terminal(t: Term, reach: Pair): Pair {
  const out: Pair = [new Float64Array(n), new Float64Array(n)];
  const pot = t.invest[0] + t.invest[1];
  for (const me of [SB, BB]) {
    const op = 1 - me, ro = reach[op], u = out[me], inv = t.invest[me];
    for (let i = 0; i < n; i++) {
      let v = 0;
      const row = i * n;
      for (let j = 0; j < n; j++) {
        const w = COND[row + j] * ro[j];
        if (w === 0) continue;
        let share: number;
        if (t.winner !== undefined) share = t.winner === me ? 1 : 0;
        else share = me === BB ? SHARE[t.pot!][row + j] : 1 - SHARE[t.pot!][j * n + i];
        v += w * (share * pot - inv);
      }
      u[i] = v;
    }
  }
  return out;
}

function cfr(node: Node, reach: Pair, t: number): Pair {
  if (node.kind === 'term') return terminal(node, reach);
  const { player: p, children, regret, sigma, avg } = node;
  const k = children.length;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let a = 0; a < k; a++) s += Math.max(0, regret[a * n + i]);
    for (let a = 0; a < k; a++) sigma[a * n + i] = s > 0 ? Math.max(0, regret[a * n + i]) / s : 1 / k;
  }
  const out: Pair = [new Float64Array(n), new Float64Array(n)];
  const cv: Pair[] = [];
  for (let a = 0; a < k; a++) {
    const r: Pair = [reach[0], reach[1]];
    r[p] = Float64Array.from(reach[p], (x, i) => x * sigma[a * n + i]);
    const v = cfr(children[a], r, t);
    cv.push(v);
    for (let i = 0; i < n; i++) {
      out[p][i] += sigma[a * n + i] * v[p][i];
      out[1 - p][i] += v[1 - p][i];
    }
  }
  for (let a = 0; a < k; a++)
    for (let i = 0; i < n; i++) {
      regret[a * n + i] = Math.max(0, regret[a * n + i] + cv[a][p][i] - out[p][i]);
      avg[a * n + i] += t * reach[p][i] * sigma[a * n + i];
    }
  return out;
}

function useAverage() {
  for (const a of acts) {
    const k = a.children.length;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < k; j++) s += a.avg[j * n + i];
      for (let j = 0; j < k; j++) a.sigma[j * n + i] = s > 0 ? a.avg[j * n + i] / s : 1 / k;
    }
  }
}

/** EV (bb) of each action per hand of the acting player, from that node on. */
const NODE_EV = new Map<string, number[][]>();
function evaluate(node: Node, reach: Pair, br: number, record = false): Pair {
  if (node.kind === 'term') return terminal(node, reach);
  const { player: p, children, sigma } = node;
  const k = children.length;
  const vals: Pair[] = [];
  for (let a = 0; a < k; a++) {
    const r: Pair = [reach[0], reach[1]];
    if (p !== br) r[p] = Float64Array.from(reach[p], (x, i) => x * sigma[a * n + i]);
    vals.push(evaluate(children[a], r, br, record));
  }
  if (record) {
    const m = mass(reach[1 - p]);
    NODE_EV.set(node.id, vals.map((v) => Array.from(v[p], (x) => (m > 0 ? x / m : 0))));
  }
  const out: Pair = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    if (p === br) out[p][i] = Math.max(...vals.map((v) => v[p][i]));
    else for (let a = 0; a < k; a++) out[p][i] += sigma[a * n + i] * vals[a][p][i];
    for (let a = 0; a < k; a++) out[1 - p][i] += vals[a][1 - p][i];
  }
  return out;
}

const ones = (): Pair => [new Float64Array(n).fill(1), new Float64Array(n).fill(1)];
const total = (v: Float64Array) => v.reduce((s, x, i) => s + x * prior[i], 0);
function exploitability() {
  useAverage();
  const base = evaluate(ROOT, ones(), -1);
  return {
    base: [total(base[SB]), total(base[BB])],
    gains: [SB, BB].map((p) => total(evaluate(ROOT, ones(), p)[p]) - total(base[p])),
  };
}

// ---------- run ----------
console.log(`${acts.length} decision nodes, ${ITER} iterations`);
const t0 = Date.now();
for (let t = 1; t <= ITER; t++) {
  cfr(ROOT, ones(), t);
  if (t % 1000 === 0 || t === ITER) {
    const saved = acts.map((a) => a.sigma.slice());
    const { gains } = exploitability();
    acts.forEach((a, i) => a.sigma.set(saved[i]));
    console.log(`iter ${t}: best-response gain SB ${(gains[0] * 1000).toFixed(1)}, BB ${(gains[1] * 1000).toFixed(1)} mbb/hand  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}
const { base, gains } = exploitability();
evaluate(ROOT, ones(), -1, true);

// ---------- extract ----------
const rangeStr = (f: number[]) =>
  CL.map((hc, i) => {
    const x = Math.round(f[i] * 20) / 20;
    return x <= 0 ? null : x >= 1 ? hc : `${hc}:${x}`;
  }).filter(Boolean).join(',');
const node = (id: string) => acts.find((a) => a.id === id)!;
const strat = (id: string, label: string) => {
  const a = node(id), j = a.labels.indexOf(label);
  return Array.from({ length: n }, (_, i) => a.sigma[j * n + i]);
};

/** The decisions written out as charts: tree node, kind, and a name for the spot (the only hand-written parts). */
const SPECS: { id: string; node: string; kind: string; title: string; label: string }[] = [
  { id: 'hu-sb-open', node: 'sb:open', kind: 'hu-open', title: 'Heads-up: button first in', label: 'First in' },
  { id: 'hu-bb-vs-limp', node: 'bb:vs-limp', kind: 'hu-vs-limp', title: 'Heads-up: BB after a limp', label: 'vs a limp' },
  { id: 'hu-bb-vs-open', node: 'bb:vs-open', kind: 'hu-vs-open', title: 'Heads-up: BB vs an open', label: 'vs a raise' },
  { id: 'hu-sb-vs-iso', node: 'sb:vs-iso', kind: 'hu-vs-iso', title: 'Heads-up: limped, BB raises', label: 'Limp, then a raise' },
  { id: 'hu-sb-vs-3bet', node: 'sb:vs-3bet', kind: 'hu-vs-3bet', title: 'Heads-up: button open, BB 3-bets', label: 'vs a 3-bet' },
  { id: 'hu-bb-vs-limp-3bet', node: 'bb:vs-limp-3bet', kind: 'hu-vs-3bet', title: 'Heads-up: limp-3-bet', label: 'vs a limp-3-bet' },
  { id: 'hu-bb-vs-4bet', node: 'bb:vs-4bet', kind: 'hu-vs-4bet', title: 'Heads-up: BB 3-bet, button 4-bets', label: 'vs a 4-bet' },
  { id: 'hu-sb-vs-5bet', node: 'sb:vs-5bet', kind: 'hu-vs-jam', title: 'Heads-up: button 4-bet, BB shoves', label: 'Shove over your 4-bet' },
  { id: 'hu-sb-vs-limp-jam', node: 'sb:vs-limp-jam', kind: 'hu-vs-jam', title: 'Heads-up: limp-3-bet, BB shoves', label: 'Shove after a limp-3-bet' },
  { id: 'hu-bb-vs-4bet-jam', node: 'bb:vs-4bet-shove', kind: 'hu-vs-jam', title: 'Heads-up: BB 3-bet, button shoves', label: 'Shove over your 3-bet' },
  { id: 'hu-bb-vs-iso-jam', node: 'bb:vs-iso-shove', kind: 'hu-vs-jam', title: 'Heads-up: BB raised a limp, button shoves', label: 'Shove after you raise a limp' },
  { id: 'hu-sb-vs-limp-shove', node: 'sb:vs-limp-shove', kind: 'hu-vs-jam', title: 'Heads-up: button limps, BB shoves', label: 'Shove after you limp' },
  { id: 'hu-sb-vs-3bet-shove', node: 'sb:vs-3bet-shove', kind: 'hu-vs-jam', title: 'Heads-up: button opens, BB shoves', label: 'Shove over your open' },
  { id: 'hu-bb-vs-open-shove', node: 'bb:vs-open-shove', kind: 'hu-vs-jam', title: 'Heads-up: button shoves first in', label: 'Button shoves first in' },
];

/** Round every action to 5% steps per hand, keeping the total at most 1 (largest remainder). */
function rounded(nodeId: string, labels: string[]): Record<string, number[]> {
  const a = node(nodeId);
  const out: Record<string, number[]> = Object.fromEntries(labels.map((l) => [l, new Array(n).fill(0)]));
  for (let i = 0; i < n; i++) {
    const f = a.labels.map((_, j) => a.sigma[j * n + i] * 20);
    const fl = f.map(Math.floor);
    let left = 20 - fl.reduce((x, y) => x + y, 0);
    const order = f.map((x, j) => [x - fl[j], j]).sort((x, y) => y[0] - x[0]);
    for (const [, j] of order) if (left-- > 0) fl[j]++;
    for (const l of labels) out[l][i] = fl[a.labels.indexOf(l)] / 20;
  }
  return out;
}
// ---------- structure: how each decision is reached, from the tree ----------
const SEAT_WORD = ['button', 'big blind'];
interface Path { player: number; label: string; to: number }
interface Where { reach: Float64Array; opp: Float64Array; path: Path[]; villainFrom: { node: string; label: string } | null; next: Record<string, string> }
const WHERE = new Map<string, Where>();
(function walk(node: Node, reach: Pair, path: Path[], last: ({ node: string; label: string } | null)[]) {
  if (node.kind === 'term') return;
  const p = node.player;
  const next: Record<string, string> = {};
  node.labels.forEach((l, j) => { const c = node.children[j]; if (c.kind === 'act') next[l] = c.id; });
  WHERE.set(node.id, { reach: reach[p], opp: reach[1 - p], path, villainFrom: last[1 - p], next });
  node.labels.forEach((l, j) => {
    const r: Pair = [reach[0], reach[1]];
    r[p] = Float64Array.from(reach[p], (x, i) => x * node.sigma[j * n + i]);
    const c = node.children[j];
    const to = c.invest[p];
    const lastNext = [...last];
    lastNext[p] = { node: node.id, label: l };
    walk(c, r, [...path, { player: p, label: l, to }], lastNext);
  });
})(ROOT, ones(), [], [null, null]);

const specOf = (nodeId: string) => SPECS.find((x) => x.node === nodeId);
const fmt = (x: number) => `${+x.toFixed(2)}bb`;
const VERB: Record<string, [string, string]> = { limp: ['limp', 'limps'], raise: ['raise to', 'raises to'], '3bet': ['3-bet to', '3-bets to'], '4bet': ['4-bet to', '4-bets to'], '5bet': ['shove all-in for', 'shoves all-in for'], allin: ['shove all-in for', 'shoves all-in for'], call: ['call', 'calls'], check: ['check', 'checks'] };
function story(path: Path[], hero: number): string {
  const parts = path.map((s) => {
    const me = s.player === hero;
    const [mine, theirs] = VERB[s.label] ?? [s.label, `${s.label}s`];
    const amount = s.label === 'limp' || s.label === 'call' || s.label === 'check' ? '' : ` ${fmt(s.to)}`;
    return `${me ? 'you' : `the ${SEAT_WORD[s.player]}`} ${me ? mine : theirs}${amount}`;
  });
  const where = `You are ${hero === SB ? 'on the button (small blind)' : 'in the big blind'}.`;
  if (!parts.length) return `Heads-up. ${where} You act first.`;
  const t = parts.join(', ');
  return `Heads-up. ${t[0].toUpperCase()}${t.slice(1)}.${path.every((s) => s.player !== hero) ? ` ${where}` : ''}`;
}
function sizeLabel(a: Act, l: string): string {
  const p = a.player, toCall = Math.max(...a.invest) - a.invest[p];
  const c = a.children[a.labels.indexOf(l)];
  const to = c.invest[p];
  if (l === 'fold') return 'Fold';
  if (l === 'check') return 'Check';
  if (l === 'limp') return `Limp ${fmt(to)}`;
  if (l === 'call') return `Call ${fmt(toCall)}`;
  if (l === 'allin' || to >= STACK) return `All-in ${fmt(STACK)}`;
  return `${l === 'raise' ? 'Raise' : l === '3bet' ? '3-bet' : l === '4bet' ? '4-bet' : l} ${fmt(to)}`;
}
const share = (r: Float64Array) => mass(r);

const charts = SPECS.map((s) => {
  const a = node(s.node), w = WHERE.get(s.node)!;
  const p = a.player;
  const labels = a.labels.filter((l) => l !== 'fold');
  const r = rounded(s.node, labels);
  const toCall = Math.max(...a.invest) - a.invest[p];
  const reach = CL.map((_, i) => w.reach[i]);
  const vf = w.villainFrom ? { chart: specOf(w.villainFrom.node)?.id ?? '', action: w.villainFrom.label } : undefined;
  return {
    id: s.id, kind: s.kind, hero: p === SB ? 'SB' : 'BB', villain: p === SB ? 'BB' : 'SB', title: s.title, label: s.label,
    line: story(w.path, p),
    pot: a.invest[0] + a.invest[1], toCall, invested: a.invest[p],
    labels: Object.fromEntries(a.labels.map((l) => [l, sizeLabel(a, l)])),
    ...(w.path.some((x) => x.player === p) ? { reach: CL.map((hc, i) => (reach[i] >= 0.9995 ? hc : reach[i] >= 0.0005 ? `${hc}:${+reach[i].toFixed(3)}` : null)).filter(Boolean).join(',') } : {}),
    ...(vf && vf.chart ? { villainFrom: vf } : {}),
    next: Object.fromEntries(Object.entries(w.next).map(([l, id]) => [l, specOf(id)?.id]).filter(([, id]) => id)),
    /** share of all deals that reach this decision (both players' lines) */
    frequency: +(share(w.reach) * share(w.opp)).toFixed(5),
    actions: Object.fromEntries(labels.map((l) => [l, rangeStr(r[l])])),
  };
});
const ev = Object.fromEntries(SPECS.map((s) => {
  const a = node(s.node), v = NODE_EV.get(s.node)!;
  return [s.id, Object.fromEntries(a.labels.map((l, j) => [l, v[j].map((x) => Math.round(x * 1000) / 1000)]))];
}));
const meta = {
  format: 'Heads-up NLHE cash, 100bb, blinds 0.5/1, no rake. The button is the small blind. Opens 2.5bb or limp; iso-raise 4bb; 3-bets to 10bb; 4-bets to 22bb; then all-in. An all-in shove is an option at every raise.',
  source: `Solved by this platform (scripts/preflop/solve-hu.ts, CFR+, ${ITER} iterations) under a model: flops are not played out, each player's share is equity times a realisation factor (the BB, out of position, realises ${OOP_R.srp} of the button's rate in single-raised and limped pots, ${OOP_R['3bp']} in 3-bet pots, ${OOP_R['4bp']} in 4-bet pots). Close to published heads-up charts, not identical to them.`,
  notation: 'postflop-solver range strings; :w is a frequency (5% steps); any hand not listed folds',
  exploitability: `Best-response gain, mbb/hand: SB ${(gains[0] * 1000).toFixed(1)}, BB ${(gains[1] * 1000).toFixed(1)}`,
  evPerSeatBb: { SB: +base[0].toFixed(4), BB: +base[1].toFixed(4) },
};
fs.writeFileSync('data/preflop/hu-charts.json', JSON.stringify({ meta, charts }, null, 1) + '\n');
fs.writeFileSync('data/preflop/hu-ev.json', JSON.stringify({ note: 'Heads-up: EV in bb of each action for each hand class (order: classes) at each chart spot, from that decision on.', classes: CL, ev }) + '\n');
console.log(`EV per hand: SB ${base[0].toFixed(3)}bb, BB ${base[1].toFixed(3)}bb`);
for (const c of charts) console.log(c.id.padEnd(20), `freq ${(100 * c.frequency).toFixed(2)}%`.padEnd(14), Object.entries(c.actions).map(([a, r]) => `${a}: ${(r as string).split(',').filter(Boolean).length}`).join(' · '));
