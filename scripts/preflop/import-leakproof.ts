// Imports the Leakproof 6-max preflop ranges into this app's chart format.
//
// Source: Leakproof 6max-100bb-norake 1.0.0
//   https://github.com/a-hanamoto/leakproof-preflop-ranges, CC BY 4.0
//   (https://creativecommons.org/licenses/by/4.0/). A copy of the source file is
//   kept in scripts/preflop/sources/.
// Changes made here: decisions renamed to this app's chart ids; actions renamed
// (raise / 3bet / 4bet / allin, and an all-in facing an all-in becomes a call);
// frequencies written as range strings; per-seat average charts added for the
// hand-history scorer. Frequencies are unchanged.
//
// Writes data/preflop/charts.json. Run: npx tsx scripts/preflop/import-leakproof.ts [nodes.json]
import fs from 'node:fs';
import { ALL_CLASSES } from '@/lib/poker/range';

const SRC = process.argv[2] ?? 'scripts/preflop/sources/leakproof-6max-100bb-norake-1.0.0.json';
interface Node {
  line: string; history: number[]; actor: string; raises: number; pot_bb: number; to_call_bb: number;
  actions: string[]; classes: Record<string, { reach: number; strategy: number[] }>;
}
const nodes = JSON.parse(fs.readFileSync(SRC, 'utf8')) as Node[];
const lc = (s: string) => s.toLowerCase();
const SEATS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

interface Act { seat: string; what: string } // what: "raise 6bb" | "allin" | "call"
const parseLine = (line: string): Act[] => (line ? line.split(', ').map((t) => { const [seat, ...rest] = t.split(' '); return { seat, what: rest.join(' ') }; }) : []);
const lineOf = (acts: Act[]) => acts.map((a) => `${a.seat} ${a.what}`).join(', ');
const byKey = new Map(nodes.map((n) => [`${n.line}|${n.actor}`, n]));

/** This app's id, kind and villain for a decision. */
function ident(n: Node): { id: string; kind: string; villain: string | null } {
  const acts = parseLine(n.line);
  const me = lc(n.actor);
  if (n.raises === 0) return { id: `rfi-${me}`, kind: 'rfi', villain: null };
  const opener = acts[0].seat;
  if (n.raises === 1) return { id: `${me}-vs-${lc(opener)}`, kind: 'vs-open', villain: opener };
  const tb = acts[1].seat;
  if (n.raises === 2) return { id: `${me}-vs-${lc(tb)}-3bet`, kind: 'vs-3bet', villain: tb };
  if (n.raises === 3) {
    const jam = acts[2].what === 'allin';
    return { id: `${me}-vs-${lc(opener)}-${jam ? 'jam' : '4bet'}`, kind: jam ? 'vs-jam' : 'vs-4bet', villain: opener };
  }
  return { id: `${me}-vs-${lc(tb)}-5bet`, kind: 'vs-jam', villain: tb };
}

/** This app's key for an action string at a decision. */
function keyOf(n: Node, what: string): string {
  if (what === 'fold' || what === 'call') return what;
  const facingJam = parseLine(n.line).some((a) => a.what === 'allin');
  if (what === 'allin') return facingJam ? 'call' : 'allin';
  return ['raise', '3bet', '4bet', '5bet'][n.raises];
}

function labelOf(n: Node, what: string): string {
  const k = keyOf(n, what);
  if (k === 'fold') return 'Fold';
  if (k === 'call') return parseLine(n.line).some((a) => a.what === 'allin') ? `Call all-in (${n.to_call_bb}bb)` : `Call ${n.to_call_bb}bb`;
  if (k === 'allin') return 'All-in 100bb';
  const size = what.replace('raise ', '');
  return `${k === 'raise' ? 'Raise' : k === '3bet' ? '3-bet' : k === '4bet' ? '4-bet' : '5-bet'} ${size}`;
}

const w = (x: number) => (x >= 0.99995 ? '' : `:${+x.toFixed(4)}`);
/** Range string of class -> frequency (only classes above zero). */
function rangeString(f: (hc: string) => number): string {
  return ALL_CLASSES.map((hc) => [hc, f(hc)] as const).filter(([, x]) => x > 0.00005).map(([hc, x]) => `${hc}${w(x)}`).join(',');
}

/** Invested by each seat at this decision. */
function invested(n: Node): Record<string, number> {
  const inv: Record<string, number> = { SB: 0.5, BB: 1 };
  for (const a of parseLine(n.line)) inv[a.seat] = a.what === 'allin' ? 100 : a.what === 'call' ? inv[a.seat] : Number(a.what.replace(/raise |bb/g, ''));
  return inv;
}

const title = (kind: string, hero: string, villain: string | null, n: Node) => {
  const acts = parseLine(n.line);
  if (kind === 'rfi') return `${hero} open`;
  if (kind === 'vs-open') return `${hero} vs ${villain} open`;
  if (kind === 'vs-3bet') return `${hero} open, ${villain} 3-bets`;
  if (kind === 'vs-4bet') return `${hero} 3-bet, ${villain} 4-bets`;
  return acts.length === 3 ? `${hero} 3-bet, ${villain} shoves` : `${hero} 4-bet, ${villain} shoves`;
};

const charts = nodes.map((n) => {
  const { id, kind, villain } = ident(n);
  const acts = parseLine(n.line);
  // round the stored strategy to 4 decimals without letting a class go over 1
  const freq = (hc: string, i: number) => n.classes[hc]?.strategy[i] ?? 0;
  const keys = n.actions.map((a) => keyOf(n, a));
  const actions: Record<string, string> = {};
  const labels: Record<string, string> = {};
  n.actions.forEach((a, i) => {
    labels[keys[i]] = labelOf(n, a);
    if (keys[i] === 'fold') return;
    actions[keys[i]] = rangeString((hc) => Math.floor(freq(hc, i) * 10000) / 10000);
  });
  // the villain's last decision and action, so its range here is known
  let villainFrom: { chart: string; action: string } | null = null;
  if (villain) {
    let k = acts.length - 1;
    while (k >= 0 && acts[k].seat !== villain) k--;
    const parent = byKey.get(`${lineOf(acts.slice(0, k))}|${villain}`);
    if (parent) villainFrom = { chart: ident(parent).id, action: keyOf(parent, acts[k].what) };
  }
  // the villain's next decision after each raise of ours
  const next: Record<string, string> = {};
  n.actions.forEach((a, i) => {
    if (a === 'fold' || keys[i] === 'call') return;
    const child = [...byKey.values()].find((c) => c.line === lineOf([...acts, { seat: n.actor, what: a }]));
    if (child) next[keys[i]] = ident(child).id;
  });
  const reached = Object.values(n.classes).some((c) => c.reach < 0.99995) || Object.keys(n.classes).length < 169;
  return {
    id, kind, hero: n.actor, villain, title: title(kind, n.actor, villain, n), line: n.line,
    pot: n.pot_bb, toCall: n.to_call_bb, invested: invested(n)[n.actor] ?? 0,
    labels, ...(reached ? { reach: rangeString((hc) => n.classes[hc]?.reach ?? 0) } : {}),
    villainFrom, next, actions,
  };
});

// average charts (all villains equally) for the hand-history scorer, which does not track the 3-bettor
function average(id: string, ttl: string, kind: string, hero: string, members: typeof charts) {
  const keys = [...new Set(members.flatMap((c) => Object.keys(c.actions)))];
  const parsed = members.map((c) => Object.fromEntries(keys.map((k) => {
    const m = new Map<string, number>();
    for (const part of (c.actions[k] ?? '').split(',').filter(Boolean)) { const [hc, x] = part.split(':'); m.set(hc, x === undefined ? 1 : Number(x)); }
    return [k, m];
  })));
  const actions = Object.fromEntries(keys.map((k) => [k, rangeString((hc) => Math.floor((parsed.reduce((s, p) => s + (p[k].get(hc) ?? 0), 0) / members.length) * 10000) / 10000)]));
  return { id, kind, hero, villain: null, title: ttl, line: '', pot: 0, toCall: 0, invested: 0, labels: {}, villainFrom: null, next: {}, actions, aggregate: true };
}
const aggregates = [
  ...SEATS.slice(0, 5).map((s) => average(`${lc(s)}-vs-3bet`, `${s} open, facing a 3-bet (all 3-bettors)`, 'vs-3bet', s, charts.filter((c) => c.kind === 'vs-3bet' && c.hero === s))),
  average('vs-4bet', '3-bettor facing a 4-bet (all spots)', 'vs-4bet', '3-bettor', charts.filter((c) => c.kind === 'vs-4bet')),
];

const meta = {
  format: '6-max NLHE cash, 100bb, blinds 0.5/1, no rake, no ante. Opens: UTG and HJ 2bb, CO and BTN 2.5bb, SB 3bb, no limps. 3-bets 3x in position, 4.5x from the SB, 5.5x from the BB. Only the BTN and BB call opens. 4-bets 2.1x in position, 2.65x out of position; then all-in.',
  source: 'Preflop ranges: Leakproof 6max-100bb-norake 1.0.0 (https://github.com/a-hanamoto/leakproof-preflop-ranges), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed: renamed to this app’s chart format; frequencies unchanged (rounded by Leakproof to 1/6 for pairs, 25% for other hands).',
  attribution: { name: 'Leakproof', url: 'https://github.com/a-hanamoto/leakproof-preflop-ranges', game: '6max-100bb-norake', version: '1.0.0', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  notation: 'postflop-solver range strings; :w is a frequency; any hand not listed folds. reach: how often the player’s own earlier actions bring each hand here.',
};
fs.writeFileSync('data/preflop/charts.json', JSON.stringify({ meta, charts: [...charts, ...aggregates] }, null, 1) + '\n');
console.log(`wrote ${charts.length} charts and ${aggregates.length} averages`);
