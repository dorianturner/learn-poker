// Turns raw solver output (scripts/solver/out/<scenario>/<flop>.json) into one
// gzipped JSON file per decision node under public/solutions/, named by content
// hash, plus public/solutions/manifest.json. Run: npx tsx scripts/build-solutions.ts
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { parseCards, cardStr } from '../lib/poker/cards';
import { flopClass, turnClass } from '../lib/poker/texture';

const RAW = 'scripts/solver/out';
const OUT = 'public/solutions';

interface RawNode {
  line: string;
  player: 'ip' | 'oop';
  board: string;
  pot_bb: number;
  bets_bb: [number, number];
  actions: { t: string; to?: number }[];
  hero: [string, number, number, number[], number[]][];
  villain: [string, number, number][];
}
interface RawDoc {
  id: string; scenario: string; flop: string; exploitability_pct_pot: number; pot_bb: number; stack_bb: number;
  sizes: Record<string, string>; ranges: { oop: string; ip: string }; meta: Record<string, unknown>;
  nodes: RawNode[]; extra: { turn_barrel?: [string, number][] };
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const r5 = (x: number) => Math.round(x * 1e5) / 1e5;

function wavg(vals: number[], w: number[]) {
  let a = 0, b = 0;
  for (let i = 0; i < vals.length; i++) {
    a += vals[i] * w[i];
    b += w[i];
  }
  return b ? a / b : 0;
}

/** Label actions with their size as % of the pot before the bet. */
function labelActions(n: RawNode) {
  const facing = Math.max(...n.bets_bb) - Math.min(...n.bets_bb);
  const potBefore = n.pot_bb - facing;
  return n.actions.map((a) => {
    if (a.t === 'bet' || a.t === 'raise' || a.t === 'allin') {
      const myBet = n.player === 'ip' ? n.bets_bb[1] : n.bets_bb[0];
      void myBet;
      const add = (a.to ?? 0);
      // postflop-solver amounts are the bet size on this street
      const pct = a.t === 'bet' ? Math.round((100 * add) / n.pot_bb) : null;
      const label = a.t === 'bet' ? `Bet ${pct}%` : a.t === 'raise' ? `Raise to ${add}bb` : `All-in ${add}bb`;
      return { t: a.t, to: add, pct, label };
    }
    return { t: a.t, label: a.t[0].toUpperCase() + a.t.slice(1), pct: null as number | null, to: undefined as number | undefined };
  }).map((a) => ({ ...a, potBefore }));
}

function orderBoard(raw: string, flop: string): string[] {
  // solver prints the flop sorted; restore the flop order as given, then turn, river
  const all = raw.match(/.{2}/g)!;
  const f = flop.match(/.{2}/g)!;
  const rest = all.filter((c) => !f.includes(c));
  return [...f, ...rest];
}

function main() {
  if (!fs.existsSync(RAW)) {
    console.log('No raw solver output yet');
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.json.gz')) fs.unlinkSync(path.join(OUT, f));

  const scenarios: Record<string, unknown> = {};
  const spots: unknown[] = [];
  const flops: unknown[] = [];
  let bytes = 0;

  for (const scen of fs.readdirSync(RAW)) {
    const dir = path.join(RAW, scen);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as RawDoc;
      scenarios[doc.scenario] ??= {
        id: doc.scenario, ...doc.meta, pot_bb: doc.pot_bb, stack_bb: doc.stack_bb, sizes: doc.sizes, ranges: doc.ranges,
        solver: 'postflop-solver (b-inary), offline', rake: 'none',
      };
      const flopCards = parseCards(doc.flop);
      let rootAgg: unknown = null;

      for (const n of doc.nodes) {
        const board = orderBoard(n.board, doc.flop);
        const hW = n.hero.map((h) => h[1]);
        const hSum = hW.reduce((a, b) => a + b, 0) || 1;
        const vW = n.villain.map((v) => v[1]);
        const vSum = vW.reduce((a, b) => a + b, 0) || 1;
        const actions = labelActions(n);
        const hEq = n.hero.map((h) => h[2]);
        const vEq = n.villain.map((v) => v[2]);
        const freqs = actions.map((_, ai) => r3(wavg(n.hero.map((h) => h[3][ai]), hW)));
        const nut = (eqs: number[], w: number[]) => wavg(eqs.map((e) => (e >= 0.8 ? 1 : 0)), w);
        const agg = {
          heroEq: r3(wavg(hEq, hW)), villEq: r3(wavg(vEq, vW)), heroNut: r3(nut(hEq, hW)), villNut: r3(nut(vEq, vW)), freqs,
          heroCombos: n.hero.length, villCombos: n.villain.length,
        };
        if (n.line === 'x') rootAgg = agg;
        const body = {
          v: 1, scenario: doc.scenario, flop: doc.flop, line: n.line, player: n.player, board, pot: n.pot_bb, bets: n.bets_bb,
          actions: actions.map(({ t, label, pct, to }) => ({ t, label, pct, to })),
          hero: { hands: n.hero.map((h) => h[0]), w: hW.map((x) => r5(x / hSum)), eq: hEq, s: n.hero.map((h) => h[3]), ev: n.hero.map((h) => h[4]) },
          villain: { hands: n.villain.map((v) => v[0]), w: vW.map((x) => r5(x / vSum)), eq: vEq },
          agg,
          exploitability: doc.exploitability_pct_pot,
        };
        const json = JSON.stringify(body);
        const hash = crypto.createHash('sha256').update(json).digest('hex').slice(0, 16);
        const gz = zlib.gzipSync(json, { level: 9 });
        bytes += gz.length;
        const name = `${hash}.json.gz`;
        fs.writeFileSync(path.join(OUT, name), gz);
        const parts = n.line.split('-');
        const turn = board[3], river = board[4];
        // compact row: [key, file, flopClass, turnClass, heroEq, freqs]
        spots.push([`${doc.scenario}/${doc.flop}/${n.line}`, name, flopClass(flopCards), turn ? turnClass(flopCards, parseCards(turn)[0]) : null, agg.heroEq, freqs]);
        void river;
        void parts;
      }

      // turn card classes for Turn card sort: good / bad barrel cards relative to the flop's average
      let turnSort = null;
      if (doc.extra.turn_barrel?.length) {
        const tb = doc.extra.turn_barrel;
        const avg = tb.reduce((a, [, f]) => a + f, 0) / tb.length;
        turnSort = { avg: r3(avg), cards: tb.map(([c, f]) => [c, r3(f)]) };
      }
      flops.push({ scenario: doc.scenario, flop: doc.flop, flopClass: flopClass(flopCards), root: rootAgg, turnSort, exploitability: doc.exploitability_pct_pot });
    }
  }
  const manifest = { v: 1, generated: new Date().toISOString(), scenarios, flops, spots };
  const mj = JSON.stringify(manifest);
  fs.writeFileSync(path.join(OUT, 'manifest.json.gz'), zlib.gzipSync(mj, { level: 9 }));
  if (fs.existsSync(path.join(OUT, 'manifest.json'))) fs.unlinkSync(path.join(OUT, 'manifest.json'));
  // the list of solved scenarios the app reads at build time (content/solved.ts): games hide until their data ships
  const solved = Object.keys(scenarios).sort();
  fs.writeFileSync(path.join(process.cwd(), 'content', 'solved-scenarios.json'), JSON.stringify(solved, null, 2) + '\n');
  console.log(`solved scenarios: ${solved.join(', ')}`);
  console.log(`manifest ${(mj.length / 1024).toFixed(0)} KB raw, ${(zlib.gzipSync(mj).length / 1024).toFixed(0)} KB gzipped`);
  console.log(`${spots.length} spot files, ${flops.length} flops, ${(bytes / 1024).toFixed(0)} KB gzipped`);
  void cardStr;
}
main();
