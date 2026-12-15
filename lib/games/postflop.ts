// Postflop game engines: deal a solved node and a hand, judge against the solver's EVs.
// Pure TypeScript: solver data comes through a SolutionsPort, the views live in
// components/game/games/postflop.tsx.
import { gameById, solvedScenarios } from '@/content/curriculum';
import { cardsText, pick } from '@/lib/poker/cards';
import { metaLine, rowByKey, solutions as defaultPort, type Manifest, type ScenarioMeta, type SolutionsPort, type SolvedNode, type SpotRow } from '@/lib/solutions';
import { why } from '@/lib/explain';
import { CLEAN_EV, evLoss } from '@/lib/scoring';
import { FLOP_CLASS_LABEL, TURN_CLASS_LABEL, type FlopClass, type TurnClass } from '@/lib/poker/texture';
import type { FreqRow, GameEngine, MakeCtx, Verdict } from './types';

export interface Seats { hero: string; vill: string; stack: number }

export interface PostflopQ {
  /** stable spot key: scenario/flop/line */
  key: string;
  spot: string;
  heroIdx: number;
  node: SolvedNode;
  /** indices into node.actions offered to the player */
  offered: number[];
  meta: string;
  names: Seats;
  /** the solve this spot comes from: its preflop line, pot, stacks and bet sizes */
  scenario?: ScenarioMeta;
  villainNote?: string;
  /** what the solve does across every spot of this kind, e.g. "On paired flops the solve checks 40%, bets 33% 60%" */
  stat?: string;
}

/** What a saved postflop mistake holds: only stable ids, resolved through the current manifest on replay. */
export interface SavedPostflop { v: 2; key: string; hand: string; spot: string }

export interface PostflopCfg {
  game: string;
  line: (l: string) => boolean;
  hero: 'ip' | 'oop';
  spotOf: (row: SpotRow) => string;
  /** filter offered actions (default: all) */
  offer?: (n: SolvedNode) => number[];
  hand?: (eq: number) => boolean;
  /** text of the action so far, from the node and its scenario's solve settings */
  story: (n: SolvedNode, sc?: ScenarioMeta) => string;
  speech: (n: SolvedNode) => string;
}

export const scenOf = (key: string) => key.split('/')[0];
const lineOf = (key: string) => key.split('/')[2];
export const splitHand = (h: string) => [h.slice(0, 2), h.slice(2, 4)];

export function seatsOf(m: Manifest | null, key: string, hero: 'ip' | 'oop'): Seats {
  const sc = m?.scenarios[scenOf(key)];
  const ip = sc?.ip ?? 'IP', oop = sc?.oop ?? 'OOP', stack = sc?.stack_bb ?? 100;
  return hero === 'ip' ? { hero: ip, vill: oop, stack } : { hero: oop, vill: ip, stack };
}

/** Rows a game can deal: its solved scenarios (from the curriculum) and its line filter. */
export function rowsFor(cfg: PostflopCfg, m: Manifest): SpotRow[] {
  const meta = gameById(cfg.game);
  const scen = new Set<string>(meta ? solvedScenarios(meta) : []);
  return m.spots.filter((r) => scen.has(scenOf(r[0])) && cfg.line(lineOf(r[0])));
}

const offeredOf = (cfg: PostflopCfg, n: SolvedNode) => (cfg.offer ? cfg.offer(n) : n.actions.map((_, i) => i));

const shapeOf = (key: string) => `${scenOf(key)}/${lineOf(key).replace(/[2-9TJQKA][cdhs]/g, '*')}`;

/** The solve's average play over every spot like this one: same scenario, same line, same board class. */
export function classStat(m: Manifest, row: SpotRow, node: SolvedNode): string | undefined {
  const turn = row[3] !== null && lineOf(row[0]).split('-').some((t) => /^[2-9TJQKA][cdhs]$/.test(t));
  const cls = turn ? row[3]! : row[2];
  const shape = shapeOf(row[0]);
  const same = m.spots.filter((r) => (turn ? r[3] : r[2]) === cls && shapeOf(r[0]) === shape && r[5].length === node.actions.length);
  if (same.length < 2) return undefined;
  const avg = node.actions.map((_, i) => same.reduce((a, r) => a + r[5][i], 0) / same.length);
  const fl = FLOP_CLASS_LABEL[cls as FlopClass] ?? cls;
  const label = turn ? `${TURN_CLASS_LABEL[cls as TurnClass].toLowerCase()} turns` : `${/^[A-Z][a-z]/.test(fl) ? fl[0].toLowerCase() + fl.slice(1) : fl} flops`;
  const parts = node.actions.map((a, i) => `${a.label.toLowerCase()} ${Math.round(avg[i] * 100)}%`);
  return `In this solve, on ${label} (${same.length} solved), the whole range plays: ${parts.join(', ')}.`;
}

function build(cfg: PostflopCfg, m: Manifest, row: SpotRow, node: SolvedNode, heroIdx: number): PostflopQ {
  return {
    stat: classStat(m, row, node),
    key: row[0], spot: cfg.spotOf(row), heroIdx, node, offered: offeredOf(cfg, node),
    meta: metaLine(m.scenarios[scenOf(row[0])], node), names: seatsOf(m, row[0], cfg.hero), scenario: m.scenarios[scenOf(row[0])],
  };
}

export async function pickNode(cfg: PostflopCfg, ctx: MakeCtx, port: SolutionsPort = defaultPort): Promise<PostflopQ | null> {
  const m = await port.manifest();
  if (!m) return null;
  let rows = rowsFor(cfg, m);
  if (ctx.spot) {
    const want = rows.filter((r) => cfg.spotOf(r) === ctx.spot);
    if (want.length) rows = want;
  }
  if (!rows.length) return null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = pick(rows, ctx.rand);
    let node: SolvedNode;
    try {
      node = await port.node(row[1]);
    } catch {
      continue;
    }
    const offered = offeredOf(cfg, node);
    // weight hands by range weight, leaning to hands where the choice matters
    const weights = node.hero.hands.map((_, i) => {
      if (cfg.hand && !cfg.hand(node.hero.eq[i])) return 0;
      const evs = offered.map((a) => node.hero.ev[i][a]);
      const gap = Math.max(...evs) - Math.min(...evs);
      return node.hero.w[i] * (0.2 + Math.min(1, gap * 2));
    });
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) continue;
    let x = ctx.rand() * total, heroIdx = 0;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i];
      if (x <= 0) {
        heroIdx = i;
        break;
      }
    }
    return build(cfg, m, row, node, heroIdx);
  }
  return null;
}

export function judgePostflop(q: PostflopQ, a: unknown): Verdict {
  const chosen = a as number;
  const n = q.node;
  const ev = n.hero.ev[q.heroIdx];
  const offeredEv = q.offered.map((i) => ev[i]);
  const best = q.offered[offeredEv.indexOf(Math.max(...offeredEv))];
  const lost = evLoss(offeredEv, q.offered.indexOf(chosen));
  const s = n.hero.s[q.heroIdx];
  const rows: FreqRow[] = n.actions.map((act, i) => ({
    label: act.label, freq: s[i], evLoss: q.offered.includes(i) ? Math.max(0, ev[best] - ev[i]) : null, chosen: i === chosen,
  }));
  const hand = cardsText(splitHand(n.hero.hands[q.heroIdx]));
  return {
    spot: q.spot, hand: `${hand} on ${cardsText(n.board)}`, action: n.actions[chosen].label, ok: null, evLost: lost,
    summary: lost < CLEAN_EV ? `${n.actions[chosen].label}: good` : `Best: ${n.actions[best].label}`,
    rows, why: why(n, q.heroIdx, chosen, hand, q.names.vill), footnote: q.meta,
    stat: q.stat, heuristic: { bigBet: /(^|-)b1$/.test(lineOf(q.key)) },
  };
}

export const serializePostflop = (q: PostflopQ): SavedPostflop => ({ v: 2, key: q.key, hand: q.node.hero.hands[q.heroIdx], spot: q.spot });

/**
 * Rebuild a saved question through the current manifest. Saves made before v2 hold a
 * content-hashed file name and a hand index: they replay only while that exact file
 * is still the one shipped for the key (then the index still points at the same hand).
 */
export async function restorePostflop(cfg: PostflopCfg, data: unknown, port: SolutionsPort = defaultPort): Promise<PostflopQ | null> {
  const x = data as Partial<SavedPostflop> & { file?: string; heroIdx?: number };
  if (!x || typeof x.key !== 'string') return null;
  const m = await port.manifest();
  const row = m ? rowByKey(m, x.key) : undefined;
  if (!m || !row) return null;
  let node: SolvedNode;
  try {
    node = await port.node(row[1]);
  } catch {
    return null;
  }
  const heroIdx = typeof x.hand === 'string' ? node.hero.hands.indexOf(x.hand) : x.file === row[1] && typeof x.heroIdx === 'number' ? x.heroIdx : -1;
  if (heroIdx < 0 || heroIdx >= node.hero.hands.length) return null;
  return build(cfg, m, row, node, heroIdx);
}

export function postflopEngine(cfg: PostflopCfg, port: SolutionsPort = defaultPort): GameEngine<PostflopQ> {
  return {
    make: (ctx) => pickNode(cfg, ctx, port),
    judge: judgePostflop,
    serialize: serializePostflop,
    restore: (d) => restorePostflop(cfg, d, port),
    available: async () => {
      const m = await port.manifest();
      return m ? [...new Set(rowsFor(cfg, m).map(cfg.spotOf))] : [];
    },
  };
}

// ---------- game configs ----------

const flopSpot = (game: string) => (r: SpotRow) => `${game}:${r[2] as FlopClass}`;
const turnSpot = (game: string) => (r: SpotRow) => `${game}:${(r[3] ?? 'brick') as TurnClass}`;

const RIVER_IP = /^x-b0-c-..-x-b0-c-..-x$/;
const TURN_IP = /^x-b0-c-..-x$/;
const RIVER_FACING = /^x-b0-c-..-x-b0-c-..-x-b[01]$/;

export const amount = (n: SolvedNode) => Math.abs(n.bets[1] - n.bets[0]);

const OPEN_SEAT: Record<string, string> = { utg: 'under the gun', hj: 'from the hijack', co: 'from the cutoff', btn: 'on the button' };

/** Preflop sizes of a solve, in order (open, then 3-bet), read from its preflop line ("CO opens to 2.5bb, BTN 3-bets to 7.5bb, ..."). */
export function preflopSizes(sc?: ScenarioMeta): number[] {
  return [...(sc?.preflop ?? '').matchAll(/([0-9]+(?:\.[0-9]+)?)bb(?! dead)/g)].map((m) => Number(m[1]));
}
const bb = (x: number | undefined) => (x === undefined ? '' : ` to ${x}bb`);

/** The bets made earlier in a node's line, with their sizes from the solve ("33%"). */
export function lineBets(n: SolvedNode, sc?: ScenarioMeta): string[] {
  const streets = ['flop', 'turn', 'river'];
  let si = 0, who: 'oop' | 'ip' = 'oop';
  const out: string[] = [];
  for (const t of n.line.split('-')) {
    if (!t) continue;
    if (/^[2-9TJQKA][cdhs]$/.test(t) || t === '..') { si++; who = 'oop'; continue; }
    if (t.startsWith('b')) {
      const opts = (sc?.sizes[`${streets[si]}_${who}`] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
      out.push(opts[Number(t.slice(1))] ?? 'a bet');
    }
    who = who === 'oop' ? 'ip' : 'oop';
  }
  return out;
}

export const CFG = {
  /** One c-bet game: the opener is drawn from whichever of BTN, CO, HJ and UTG vs BB are solved (see content/curriculum.ts). */
  btnVsBbFlop: {
    game: 'btn-vs-bb-flop', line: (l) => l === 'x', hero: 'ip', spotOf: flopSpot('btn-vs-bb-flop'),
    story: (n, sc) => `You open ${OPEN_SEAT[n.scenario.split('-')[0]] ?? ''}${bb(preflopSizes(sc)[0])}, the big blind calls. Flop: BB checks to you.`,
    speech: () => 'Check',
  },
  huCbet: {
    game: 'hu-cbet', line: (l) => l === 'x', hero: 'ip', spotOf: flopSpot('hu-cbet'),
    story: (_n, sc) => `Heads-up. You raise the button${bb(preflopSizes(sc)[0])}, the big blind calls. Flop: BB checks to you.`,
    speech: () => 'Check',
  },
  huDefend: {
    game: 'hu-defend', line: (l) => l === 'x-b0' || l === 'x-b1', hero: 'oop', spotOf: flopSpot('hu-defend'),
    story: (n, sc) => `Heads-up. The button raises${bb(preflopSizes(sc)[0])}, you call in the big blind and check. The button bets ${amount(n)}bb.`,
    speech: (n) => `Bet ${amount(n)}bb`,
  },
  threeBetPotFlop: {
    game: '3bet-pot-flop', line: (l) => l === 'x', hero: 'ip', spotOf: flopSpot('3bet-pot-flop'),
    story: (_n, sc) => `The cutoff opens${bb(preflopSizes(sc)[0])}, you 3-bet${bb(preflopSizes(sc)[1])} on the button, the cutoff calls. Flop: CO checks to you (BTN).`,
    speech: () => 'Check',
  },
  bbVsCbet: {
    game: 'bb-vs-cbet', line: (l) => l === 'x-b0' || l === 'x-b1', hero: 'oop', spotOf: flopSpot('bb-vs-cbet'),
    story: (n, sc) => `The button opens${bb(preflopSizes(sc)[0])}, you call in the big blind and check. The button bets ${amount(n)}bb.`,
    speech: (n) => `Bet ${amount(n)}bb`,
  },
  barrelOrGiveUp: {
    game: 'barrel-or-give-up', line: (l) => TURN_IP.test(l), hero: 'ip', spotOf: turnSpot('barrel-or-give-up'),
    story: (n, sc) => `Flop: BB checks, you bet ${lineBets(n, sc)[0]}, BB calls. Turn ${n.board[3]}: BB checks.`, speech: () => 'Check',
  },
  riverBluff: {
    game: 'river-bluff-or-check', line: (l) => RIVER_IP.test(l), hero: 'ip', spotOf: turnSpot('river-bluff-or-check'),
    hand: (eq) => eq < 0.3,
    story: (n, sc) => `Flop: you bet ${lineBets(n, sc)[0]}, BB calls. Turn ${n.board[3]}: you bet ${lineBets(n, sc)[1]}, BB calls. River ${n.board[4]}: BB checks.`, speech: () => 'Check',
  },
  bluffCatcher: {
    game: 'bluff-catcher', line: (l) => RIVER_FACING.test(l), hero: 'oop',
    spotOf: (r) => `bluff-catcher:${r[0].endsWith('b0') ? '75' : '150'}`,
    hand: (eq) => eq > 0.12 && eq < 0.8,
    offer: (n) => n.actions.map((a, i) => (a.t === 'fold' || a.t === 'call' ? i : -1)).filter((i) => i >= 0),
    story: (n) => `You defended the big blind and called a flop and a turn bet. River ${n.board[4]}: you check, the button bets ${amount(n)}bb.`,
    speech: (n) => `Bet ${amount(n)}bb`,
  },
} satisfies Record<string, PostflopCfg>;
