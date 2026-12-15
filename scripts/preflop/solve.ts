// 6-max preflop solver (CFR+ with linear averaging) under an equity-realisation model.
//
// Game: 100bb, blinds 0.5/1, no rake, no ante. The first player in opens (2.5bb,
// SB 3bb) or folds; the SB never limps. After an open, each later player folds,
// calls or 3-bets. After a cold call, each later player folds or squeezes; facing a
// squeeze the opener, then the caller, fold or call. Facing a 3-bet the opener folds,
// calls or 4-bets; the 3-bettor folds, calls or 5-bets all-in; the opener folds or
// calls. Players behind a 3-bet or squeeze fold, and nobody over-calls, so pots
// that see a flop are heads-up, or 3-way only after a called squeeze.
// Sizes: 3-bet 3x in position, 4x out of position; squeeze adds one open per caller;
// 4-bet 2.2x; 5-bet all-in.
//
// Pots that see a flop are not played out. Each player's share of the pot is their
// equity weighted by a realisation factor:
//   R = position x (1 + G x (equity - fair share)) x (1 + L x playability)
// position: in position 1, out of position 0.85 (single-raised), 0.8 (3-bet),
// 0.85 (4-bet); all-in pots use raw equity. G is 0.5 in single-raised pots and
// 1.5 in 3-bet and 4-bet pots (tuned so fold-to-3-bet and fold-to-4-bet land
// near published 100bb charts). Env PF_OOP, PF_G, PF_G3, PF_OUT override. Strong hands realise more, weak hands
// less; suited, connected hands and pairs a little more. 3-way equity is estimated
// from pairwise equities.
//
// Writes data/preflop/solve/ (charts.json, ev.json, solve-report.json): a model
// reference only. The app's 6-max charts come from scripts/preflop/import-leakproof.ts.
// Run: npx tsx scripts/preflop/solve.ts [iterations]
import fs from 'node:fs';
import { classCombos } from '@/lib/poker/range';

const ITER = Number(process.argv[2] ?? 1500);
const POS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'] as const;
const P = 6, SB = 4, BB = 5;
const POST_RANK = [2, 3, 4, 5, 0, 1]; // postflop order: SB, BB, UTG, HJ, CO, BTN (last = in position)
const STACK = 100;
type PotType = 'srp' | '3bp' | '4bp' | 'allin';
const [oS, o3, o4] = (process.env.PF_OOP ?? '0.85,0.8,0.85').split(',').map(Number);
const OOP_R: Record<PotType, number> = { srp: oS, '3bp': o3, '4bp': o4, allin: 1 };
const OUT = process.env.PF_OUT ?? 'data/preflop/solve';
const G = Number(process.env.PF_G ?? 0.5), L = Number(process.env.PF_L ?? 0.5);
// G in 3-bet and 4-bet pots: at a low stack-to-pot ratio weak hands realise even less
const G3 = Number(process.env.PF_G3 ?? 1.5);
const GT: Record<PotType, number> = { srp: G, '3bp': G3, '4bp': G3, allin: 0 };

const E = JSON.parse(fs.readFileSync('data/preflop/equity.json', 'utf8')) as { classes: string[]; eq: number[]; pairs: number[] };
const CL = E.classes;
const n = CL.length;
const EQ = Float64Array.from(E.eq);
const combos = CL.map(classCombos);
const prior = Float64Array.from(combos, (c) => c / 1326);
// P(opponent holds class j | I hold class i), card removal included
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
  if (a === 12 && b <= 3) p += 0.05; // wheel aces
  return p;
}
const PLAY = Float64Array.from(CL, playability);
{
  const mean = PLAY.reduce((s, x, i) => s + x * prior[i], 0);
  for (let i = 0; i < n; i++) PLAY[i] -= mean;
}

// share of the pot for the OOP hand i against the IP hand j, per pot type
const SHARE: Record<PotType, Float64Array> = { srp: new Float64Array(n * n), '3bp': new Float64Array(n * n), '4bp': new Float64Array(n * n), allin: new Float64Array(n * n) };
for (const t of Object.keys(SHARE) as PotType[]) {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const eo = EQ[i * n + j], ei = 1 - eo;
      if (t === 'allin') { SHARE[t][i * n + j] = eo; continue; }
      const ro = OOP_R[t] * (1 + GT[t] * (eo - 0.5)) * (1 + L * PLAY[i]);
      const rip = 1 * (1 + GT[t] * (ei - 0.5)) * (1 + L * PLAY[j]);
      SHARE[t][i * n + j] = (eo * ro) / (eo * ro + ei * rip || 1);
    }
}

// ---------- tree ----------
type Terminal =
  | { kind: 'term'; t: 'win'; invest: number[]; winner: number }
  | { kind: 'term'; t: 'hu'; invest: number[]; p: number; q: number; pot: PotType }
  | { kind: 'term'; t: '3way'; invest: number[]; players: [number, number, number] };
type Act = { kind: 'act'; id: string; player: number; labels: string[]; children: Node[]; regret: Float64Array; avg: Float64Array; sigma: Float64Array };
type Node = Terminal | Act;
const acts: Act[] = [];
const blinds = () => [0, 0, 0, 0, 0.5, 1];

function act(id: string, player: number, entries: [string, Node][]): Act {
  const k = entries.length;
  const a: Act = { kind: 'act', id, player, labels: entries.map((e) => e[0]), children: entries.map((e) => e[1]), regret: new Float64Array(k * n), avg: new Float64Array(k * n), sigma: new Float64Array(k * n) };
  acts.push(a);
  return a;
}
const hu = (invest: number[], p: number, q: number, pot: PotType): Terminal => ({ kind: 'term', t: 'hu', invest, p, q, pot });
const win = (invest: number[], winner: number): Terminal => ({ kind: 'term', t: 'win', invest, winner });
const r2 = (x: number) => Math.round(x * 2) / 2;
const isIp = (a: number, b: number) => POST_RANK[a] > POST_RANK[b];

function threeBet(k: number, m: number, O: number, base: number[]): Node {
  const T3 = (isIp(m, k) ? 3 : 4) * O;
  const T4 = r2(2.2 * T3);
  const pre = `${POS[k]}-${POS[m]}`;
  const i3 = [...base]; i3[m] = T3;
  const c3 = [...i3]; c3[k] = T3;
  const i4 = [...i3]; i4[k] = T4;
  const c4 = [...i4]; c4[m] = T4;
  const i5 = [...i4]; i5[m] = STACK;
  const c5 = [...i5]; c5[k] = STACK;
  const facing5 = act(`${pre}:vs5`, k, [['fold', win(i5, m)], ['call', hu(c5, k, m, 'allin')]]);
  const facing4 = act(`${pre}:vs4`, m, [['fold', win(i4, k)], ['call', hu(c4, k, m, '4bp')], ['5bet', facing5]]);
  return act(`${pre}:vs3`, k, [['fold', win(i3, m)], ['call', hu(c3, k, m, '3bp')], ['4bet', facing4]]);
}

function squeeze(k: number, c: number, s: number, O: number, base: number[]): Node {
  const S = (isIp(s, k) && isIp(s, c) ? 4 : 5) * O;
  const pre = `${POS[k]}-${POS[c]}-${POS[s]}`;
  const inv = [...base]; inv[s] = S;
  const openerFolds = [...inv];
  const cA = [...openerFolds]; cA[c] = S;
  const callerAlone = act(`${pre}:sqz-caller`, c, [['fold', win(openerFolds, s)], ['call', hu(cA, c, s, '3bp')]]);
  const oC = [...inv]; oC[k] = S;
  const both = [...oC]; both[c] = S;
  const callerAfterCall = act(`${pre}:sqz-caller-2`, c, [['fold', hu(oC, k, s, '3bp')], ['call', { kind: 'term', t: '3way', invest: both, players: [k, c, s] }]]);
  return act(`${pre}:sqz-opener`, k, [['fold', callerAlone], ['call', callerAfterCall]]);
}

function afterOpen(k: number, O: number, m: number, caller: number): Node {
  const inv = blinds();
  inv[k] = O;
  if (caller >= 0) inv[caller] = O;
  if (m > BB) return caller < 0 ? win(inv, k) : hu(inv, k, caller, 'srp');
  if (caller < 0)
    return act(`${POS[k]}-${POS[m]}:vsopen`, m, [
      ['fold', afterOpen(k, O, m + 1, -1)],
      ['call', afterOpen(k, O, m + 1, m)],
      ['3bet', threeBet(k, m, O, inv)],
    ]);
  return act(`${POS[k]}-${POS[caller]}-${POS[m]}:vscall`, m, [
    ['fold', afterOpen(k, O, m + 1, caller)],
    ['squeeze', squeeze(k, caller, m, O, inv)],
  ]);
}

function firstIn(k: number): Node {
  if (k === BB) return win(blinds(), BB);
  const O = k === SB ? 3 : 2.5;
  return act(`${POS[k]}:rfi`, k, [['fold', firstIn(k + 1)], ['raise', afterOpen(k, O, k + 1, -1)]]);
}
const ROOT = firstIn(0);

// ---------- values ----------
type Vecs = Float64Array[];
const newVecs = () => Array.from({ length: P }, () => new Float64Array(n));
const mass = (r: Float64Array) => { let s = 0; for (let i = 0; i < n; i++) s += prior[i] * r[i]; return s; };

function terminal(t: Terminal, reach: Vecs): Vecs {
  const S = reach.map(mass);
  const out = newVecs();
  const pot = t.invest.reduce((a, b) => a + b, 0);
  const prodExcept = (...skip: number[]) => { let x = 1; for (let m = 0; m < P; m++) if (!skip.includes(m)) x *= S[m]; return x; };
  if (t.t === 'win') {
    for (let k = 0; k < P; k++) out[k].fill((k === t.winner ? pot - t.invest[k] : -t.invest[k]) * prodExcept(k));
    return out;
  }
  const inPot = t.t === 'hu' ? [t.p, t.q] : t.players;
  for (let k = 0; k < P; k++) if (!inPot.includes(k)) out[k].fill(-t.invest[k] * prodExcept(k));
  const F = prodExcept(...inPot);
  if (t.t === 'hu') {
    const sh = SHARE[t.pot];
    const oop = POST_RANK[t.p] < POST_RANK[t.q] ? t.p : t.q;
    for (const [me, op] of [[t.p, t.q], [t.q, t.p]] as const) {
      const ro = reach[op], u = out[me], meOop = me === oop, inv = t.invest[me];
      for (let i = 0; i < n; i++) {
        let v = 0;
        const row = i * n;
        for (let j = 0; j < n; j++) {
          const w = COND[row + j] * ro[j];
          if (w === 0) continue;
          const share = meOop ? sh[row + j] : 1 - sh[j * n + i];
          v += w * (share * pot - inv);
        }
        u[i] = F * v;
      }
    }
    return out;
  }
  // 3-way: P(x wins) ~ e(x,y) e(x,z), normalised; realisation by position order
  const order = [...t.players].sort((a, b) => POST_RANK[a] - POST_RANK[b]);
  const posR = new Map([[order[0], 0.85], [order[1], 0.92], [order[2], 1]]);
  for (const me of t.players) {
    const [y, z] = t.players.filter((x) => x !== me);
    const ry = reach[y], rz = reach[z], u = out[me], inv = t.invest[me];
    const Rm = posR.get(me)!, Ry = posR.get(y)!, Rz = posR.get(z)!;
    const ny: number[] = [], nz: number[] = [];
    for (let j = 0; j < n; j++) if (ry[j] > 0) ny.push(j);
    for (let l = 0; l < n; l++) if (rz[l] > 0) nz.push(l);
    for (let i = 0; i < n; i++) {
      let v = 0;
      const row = i * n;
      for (const j of ny) {
        const wj = COND[row + j] * ry[j];
        if (wj === 0) continue;
        const eij = EQ[row + j];
        for (const l of nz) {
          const w = wj * COND[row + l] * rz[l];
          if (w === 0) continue;
          const a = eij * EQ[row + l] * Rm * (1 + L * PLAY[i]);
          const b = EQ[j * n + i] * EQ[j * n + l] * Ry * (1 + L * PLAY[j]);
          const c = EQ[l * n + i] * EQ[l * n + j] * Rz * (1 + L * PLAY[l]);
          v += w * ((a / (a + b + c)) * pot - inv);
        }
      }
      u[i] = F * v;
    }
  }
  return out;
}

/** CFR+ pass: returns counterfactual values for every player; updates regrets and averages. */
function cfr(node: Node, reach: Vecs, t: number, learn: boolean): Vecs {
  if (node.kind === 'term') return terminal(node, reach);
  const { player: p, children, regret, sigma, avg } = node;
  const k = children.length;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let a = 0; a < k; a++) s += Math.max(0, regret[a * n + i]);
    for (let a = 0; a < k; a++) sigma[a * n + i] = s > 0 ? Math.max(0, regret[a * n + i]) / s : 1 / k;
  }
  const out = newVecs();
  const childVals: Vecs[] = [];
  for (let a = 0; a < k; a++) {
    const r2v = reach.slice();
    const rp = new Float64Array(n);
    for (let i = 0; i < n; i++) rp[i] = reach[p][i] * sigma[a * n + i];
    r2v[p] = rp;
    const cv = cfr(children[a], r2v, t, learn);
    childVals.push(cv);
    for (let m = 0; m < P; m++) {
      const o = out[m], c = cv[m];
      if (m === p) for (let i = 0; i < n; i++) o[i] += sigma[a * n + i] * c[i];
      else for (let i = 0; i < n; i++) o[i] += c[i];
    }
  }
  if (learn) {
    for (let a = 0; a < k; a++) {
      const c = childVals[a][p];
      for (let i = 0; i < n; i++) {
        regret[a * n + i] = Math.max(0, regret[a * n + i] + c[i] - out[p][i]);
        avg[a * n + i] += t * reach[p][i] * sigma[a * n + i];
      }
    }
  }
  return out;
}

/** Fix every node's strategy to its average (for evaluation). */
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

/** Values with fixed sigmas; best response for player br (max at its nodes) when br >= 0. */
/** Per node: EV (bb) of each action for each hand of the acting player, from that point on. */
const NODE_EV = new Map<string, number[][]>();
function evaluate(node: Node, reach: Vecs, br: number, record = false): Vecs {
  if (node.kind === 'term') return terminal(node, reach);
  const { player: p, children, sigma } = node;
  const k = children.length;
  const out = newVecs();
  const vals: Vecs[] = [];
  for (let a = 0; a < k; a++) {
    const r2v = reach.slice();
    if (p !== br) {
      const rp = new Float64Array(n);
      for (let i = 0; i < n; i++) rp[i] = reach[p][i] * sigma[a * n + i];
      r2v[p] = rp;
    }
    vals.push(evaluate(children[a], r2v, br, record));
  }
  if (record) {
    // counterfactual values are weighted by the others' reach; divide it out
    let others = 1;
    for (let m = 0; m < P; m++) if (m !== p) others *= mass(reach[m]);
    NODE_EV.set(node.id, vals.map((v) => Array.from(v[p], (x) => (others > 0 ? x / others : 0))));
  }
  for (let m = 0; m < P; m++) {
    for (let i = 0; i < n; i++) {
      if (m === p && p === br) {
        let best = -Infinity;
        for (let a = 0; a < k; a++) best = Math.max(best, vals[a][m][i]);
        out[m][i] = best;
      } else if (m === p) {
        let v = 0;
        for (let a = 0; a < k; a++) v += sigma[a * n + i] * vals[a][m][i];
        out[m][i] = v;
      } else {
        let v = 0;
        for (let a = 0; a < k; a++) v += vals[a][m][i];
        out[m][i] = v;
      }
    }
  }
  return out;
}

const ones = () => Array.from({ length: P }, () => new Float64Array(n).fill(1));
const total = (v: Float64Array) => v.reduce((s, x, i) => s + x * prior[i], 0);

function exploitability() {
  useAverage();
  const base = evaluate(ROOT, ones(), -1).map(total);
  const gains = POS.map((_, p) => total(evaluate(ROOT, ones(), p)[p]) - base[p]);
  return { base, gains };
}

// ---------- run ----------
console.log(`${acts.length} decision nodes, ${ITER} iterations`);
const t0 = Date.now();
for (let t = 1; t <= ITER; t++) {
  cfr(ROOT, ones(), t, true);
  if (t % 500 === 0 || t === ITER) {
    const saved = acts.map((a) => a.sigma.slice());
    const { gains } = exploitability();
    acts.forEach((a, i) => a.sigma.set(saved[i]));
    console.log(`iter ${t}: best-response gain per seat (mbb/hand) ${gains.map((g) => (g * 1000).toFixed(1)).join(' ')}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}
const { base, gains } = exploitability();

// ---------- extract charts ----------
const strat = (id: string) => {
  const a = acts.find((x) => x.id === id)!;
  return Object.fromEntries(a.labels.map((l, j) => [l, Array.from({ length: n }, (_, i) => a.sigma[j * n + i])]));
};
/** Reach-weighted average of several nodes' strategies (weights: how often each node is reached). */
function reachWeights(): Map<string, Float64Array> {
  // per hand of the acting player: how often the node is reached holding that hand
  const w = new Map<string, Float64Array>();
  const walk = (node: Node, reach: Vecs) => {
    if (node.kind === 'term') return;
    const others = reach.reduce((x, r, m) => (m === node.player ? x : x * mass(r)), 1);
    w.set(node.id, Float64Array.from(reach[node.player], (x) => x * others));
    node.children.forEach((c, a) => {
      const r2v = reach.slice();
      r2v[node.player] = Float64Array.from(reach[node.player], (x, i) => x * node.sigma[a * n + i]);
      walk(c, r2v);
    });
  };
  walk(ROOT, ones());
  return w;
}
const RW = reachWeights();
evaluate(ROOT, ones(), -1, true);
/** Reach-weighted EV per action for blended charts (fold included). */
function blendEv(ids: string[], labels: string[]) {
  const out: Record<string, number[]> = Object.fromEntries(labels.map((l) => [l, new Array(n).fill(0)]));
  const tot = new Array(n).fill(0);
  for (const id of ids) {
    const a = acts.find((x) => x.id === id)!;
    const w = RW.get(id), ev = NODE_EV.get(id);
    if (!w || !ev) continue;
    for (let i = 0; i < n; i++) {
      for (const l of labels) out[l][i] += w[i] * ev[a.labels.indexOf(l)][i];
      tot[i] += w[i];
    }
  }
  for (const l of labels) for (let i = 0; i < n; i++) out[l][i] = tot[i] > 0 ? out[l][i] / tot[i] : 0;
  return out;
}
function blend(ids: string[], labels: string[]) {
  const out: Record<string, number[]> = Object.fromEntries(labels.map((l) => [l, new Array(n).fill(0)]));
  const tot = new Array(n).fill(0);
  for (const id of ids) {
    const a = acts.find((x) => x.id === id)!;
    const w = RW.get(id);
    if (!w) continue;
    for (let i = 0; i < n; i++) {
      for (const l of labels) out[l][i] += w[i] * a.sigma[a.labels.indexOf(l) * n + i];
      tot[i] += w[i];
    }
  }
  for (const l of labels) for (let i = 0; i < n; i++) out[l][i] = tot[i] > 0 ? out[l][i] / tot[i] : 0;
  return out;
}
const rangeStr = (f: number[]) =>
  CL.map((hc, i) => {
    const x = Math.round(f[i] * 20) / 20; // 5% steps
    return x <= 0 ? null : x >= 1 ? hc : `${hc}:${x}`;
  }).filter(Boolean).join(',');
const lower = (p: string) => p.toLowerCase();

type ChartOut = { id: string; kind: string; hero: string; villain?: string; title: string; actions: Record<string, string> };
const charts: ChartOut[] = [];
for (let k = 0; k < 5; k++) charts.push({ id: `rfi-${lower(POS[k])}`, kind: 'rfi', hero: POS[k], title: `${POS[k]} open`, actions: { raise: rangeStr(strat(`${POS[k]}:rfi`).raise) } });
for (let k = 0; k < 5; k++)
  for (let m = k + 1; m < P; m++) {
    const s = strat(`${POS[k]}-${POS[m]}:vsopen`);
    charts.push({ id: `${lower(POS[m])}-vs-${lower(POS[k])}`, kind: 'vs-open', hero: POS[m], villain: POS[k], title: `${POS[m]} vs ${POS[k]} open`, actions: { '3bet': rangeStr(s['3bet']), call: rangeStr(s.call) } });
  }
for (let k = 0; k < 5; k++) {
  const ids = POS.slice(k + 1).map((m) => `${POS[k]}-${m}:vs3`);
  const s = blend(ids, ['4bet', 'call']);
  charts.push({ id: `${lower(POS[k])}-vs-3bet`, kind: 'vs-3bet', hero: POS[k], title: `${POS[k]} open, facing a 3-bet (all 3-bettors)`, actions: { '4bet': rangeStr(s['4bet']), call: rangeStr(s.call) } });
  for (let m = k + 1; m < P; m++) {
    const one = strat(`${POS[k]}-${POS[m]}:vs3`);
    charts.push({ id: `${lower(POS[k])}-vs-${lower(POS[m])}-3bet`, kind: 'vs-3bet', hero: POS[k], villain: POS[m], title: `${POS[k]} open, ${POS[m]} 3-bets`, actions: { '4bet': rangeStr(one['4bet']), call: rangeStr(one.call) } });
  }
}
for (const a of acts.filter((x) => x.id.endsWith(':vs4'))) {
  const [k, m] = a.id.split(':')[0].split('-');
  const s4 = strat(a.id);
  charts.push({ id: `${lower(m)}-vs-${lower(k)}-4bet`, kind: 'vs-4bet', hero: m, villain: k, title: `${m} 3-bet, ${k} 4-bets`, actions: { '5bet': rangeStr(s4['5bet']), call: rangeStr(s4.call) } });
}
{
  const ids = acts.filter((a) => a.id.endsWith(':vs4')).map((a) => a.id);
  const s = blend(ids, ['5bet', 'call']);
  charts.push({ id: 'vs-4bet', kind: 'vs-4bet', hero: '3-bettor', title: '3-bettor facing a 4-bet (all spots)', actions: { '5bet': rangeStr(s['5bet']), call: rangeStr(s.call) } });
}

const meta = {
  format: '6-max NLHE cash, 100bb, blinds 0.5/1, no rake. Opens 2.5bb (SB 3bb, no limps); 3-bets 3x in position, 4x out of position; 4-bets 2.2x; 5-bet all-in.',
  source: `Solved by this platform (scripts/preflop/solve.ts, CFR+, ${ITER} iterations) under a model. Pots that see a flop are heads-up, or 3-way after a called squeeze; nobody over-calls and the SB never limps. Flops are not played out: each player's share of the pot is their equity times a realisation factor (out of position realises less, ${OOP_R.srp} of the in-position rate in single-raised pots, ${OOP_R['3bp']} in 3-bet pots, ${OOP_R['4bp']} in 4-bet pots; strong hands more, weak hands less; suited, connected hands and pairs slightly more). Close to published solver charts, not identical to them.`,
  notation: 'postflop-solver range strings; :w is a frequency (5% steps); any hand not listed folds',
  exploitability: `Best-response gain per seat, mbb/hand: ${POS.map((p, i) => `${p} ${(gains[i] * 1000).toFixed(1)}`).join(', ')}`,
};
// EV of every action for every hand at each chart's spot (bb, from that decision on)
const UP = (x: string) => x.toUpperCase();
function nodesFor(c: ChartOut): string[] {
  let m: RegExpMatchArray | null;
  if ((m = c.id.match(/^rfi-(\w+)$/))) return [`${UP(m[1])}:rfi`];
  if ((m = c.id.match(/^(\w+)-vs-(\w+)-3bet$/))) return [`${UP(m[1])}-${UP(m[2])}:vs3`];
  if ((m = c.id.match(/^(\w+)-vs-(\w+)-4bet$/))) return [`${UP(m[2])}-${UP(m[1])}:vs4`];
  if ((m = c.id.match(/^(\w+)-vs-3bet$/))) { const k = UP(m[1]); return acts.filter((a) => a.id.startsWith(`${k}-`) && a.id.endsWith(':vs3') && a.id.split(':')[0].split('-').length === 2).map((a) => a.id); }
  if (c.id === 'vs-4bet') return acts.filter((a) => a.id.endsWith(':vs4')).map((a) => a.id);
  if ((m = c.id.match(/^(\w+)-vs-(\w+)$/))) return [`${UP(m[2])}-${UP(m[1])}:vsopen`];
  throw new Error(`no node for ${c.id}`);
}
const evOut: Record<string, Record<string, number[]>> = {};
for (const c of charts) {
  const ids = nodesFor(c);
  const labels = acts.find((a) => a.id === ids[0])!.labels;
  const ev = ids.length === 1 ? Object.fromEntries(labels.map((l, j) => [l, NODE_EV.get(ids[0])![j]])) : blendEv(ids, labels);
  evOut[c.id] = Object.fromEntries(Object.entries(ev).map(([l, v]) => [l === 'raise' && c.kind !== 'rfi' ? l : l, v.map((x) => Math.round(x * 1000) / 1000)]));
}
fs.writeFileSync(`${OUT}/ev.json`, JSON.stringify({ note: 'EV in bb of each action for each hand class (order: classes) at each chart spot, from that decision on, against the solved strategies.', classes: CL, ev: evOut }) + '\n');
fs.writeFileSync(`${OUT}/charts.json`, JSON.stringify({ meta, charts }, null, 1) + '\n');
fs.writeFileSync(`${OUT}/solve-report.json`, JSON.stringify({ iterations: ITER, seconds: (Date.now() - t0) / 1000, evPerSeatBb: Object.fromEntries(POS.map((p, i) => [p, +base[i].toFixed(4)])), gainPerSeatMbb: Object.fromEntries(POS.map((p, i) => [p, +(gains[i] * 1000).toFixed(2)])) }, null, 1) + '\n');
console.log('EV per seat (bb/hand):', POS.map((p, i) => `${p} ${base[i].toFixed(3)}`).join(', '));
console.log(`wrote ${charts.length} charts`);
