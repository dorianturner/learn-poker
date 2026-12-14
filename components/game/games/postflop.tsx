'use client';
import { pick } from '@/lib/poker/cards';
import { loadManifest, loadNode, metaLine, type Manifest, type SolvedNode, type SpotRow } from '@/lib/solutions';
import { why } from '@/lib/explain';
import { evLoss } from '@/lib/scoring';
import { FLOP_CLASS_LABEL, TURN_CLASS_LABEL, type FlopClass, type TurnClass } from '@/lib/poker/texture';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { Table } from '../Table';
import type { FreqRow, GameImpl, MakeCtx, Verdict } from '../types';

export interface PostflopQ {
  file: string;
  key: string;
  spot: string;
  heroIdx: number;
  node: SolvedNode;
  /** indices into node.actions offered to the player */
  offered: number[];
  meta: string;
  villainNote?: string;
}

interface Cfg {
  game: string;
  /** solver scenarios the game draws from (one is picked per question) */
  scenarios: string[];
  line: (l: string) => boolean;
  hero: 'ip' | 'oop';
  spotOf: (row: SpotRow) => string;
  /** filter offered actions (default: all) */
  offer?: (n: SolvedNode) => number[];
  hand?: (eq: number) => boolean;
  /** text of the action so far */
  story: (n: SolvedNode, m: Manifest) => string;
  speech: (n: SolvedNode) => string;
}

const scenOf = (key: string) => key.split('/')[0];
const seatNames = (m: Manifest, scen: string) => ({ ip: m.scenarios[scen]?.ip ?? 'IP', oop: m.scenarios[scen]?.oop ?? 'OOP' });

export async function pickNode(cfg: Cfg, ctx: MakeCtx): Promise<PostflopQ | null> {
  const m = await loadManifest();
  if (!m) return null;
  let rows = m.spots.filter((r) => cfg.scenarios.includes(r[0].split('/')[0]) && cfg.line(r[0].split('/')[2]));
  if (ctx.spot) {
    const want = rows.filter((r) => cfg.spotOf(r) === ctx.spot);
    if (want.length) rows = want;
  }
  if (!rows.length) return null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = pick(rows, ctx.rand);
    let node: SolvedNode;
    try {
      node = await loadNode(row[1]);
    } catch {
      continue;
    }
    const offered = cfg.offer ? cfg.offer(node) : node.actions.map((_, i) => i);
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
    return { file: row[1], key: row[0], spot: cfg.spotOf(row), heroIdx, node, offered, meta: metaLine(m.scenarios[scenOf(row[0])], node) };
  }
  return null;
}

export function judgePostflop(q: PostflopQ, a: unknown, names: { hero: string; vill: string }): Verdict {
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
    summary: lost < 0.05 ? `${n.actions[chosen].label}: good` : `Best: ${n.actions[best].label}`,
    rows, why: why(n, q.heroIdx, chosen, hand, names.vill), footnote: q.meta,
  };
}

export const splitHand = (h: string) => [h.slice(0, 2), h.slice(2, 4)];

export function PostflopView({ q, submit, locked, cfg, names }: { q: PostflopQ; submit: (a: unknown) => void; locked: boolean; cfg: Pick<Cfg, 'story' | 'speech'>; names: { hero: string; vill: string; stack: number }; }) {
  const n = q.node;
  const heroBet = cfg && n.player === 'ip' ? n.bets[1] : n.bets[0];
  const villBet = n.player === 'ip' ? n.bets[0] : n.bets[1];
  const keys = ['1', '2', '3', '4'];
  return (
    <>
      {q.villainNote ? <div className="villain-card"><b>Villain:</b> {q.villainNote}</div> : null}
      <Table
        hero={names.hero}
        villain={names.vill}
        heroCards={splitHand(n.hero.hands[q.heroIdx])}
        board={n.board}
        pot={n.pot}
        heroStack={names.stack - heroBet}
        villStack={names.stack - villBet}
        speech={cfg.speech(n)}
        headsUp={q.key.startsWith('hu-')}
      />
      <p className="meta" style={{ textAlign: 'center', margin: 0 }}>{cfg.story(n, null as unknown as Manifest)}</p>
      <ActionBar
        enabled={!locked}
        actions={q.offered.map((i, k) => {
          const a = n.actions[i];
          const alt = a.t === 'fold' ? ['F'] : a.t === 'raise' || a.t === 'allin' ? ['R'] : a.t === 'check' ? ['X'] : a.t === 'call' ? ['C'] : [];
          const label = a.t === 'bet' ? `${a.label} · ${a.to}bb` : a.label;
          return { label, key: keys[k], alt, onPress: () => submit(i) };
        })}
      />
    </>
  );
}

const flopSpot = (game: string) => (r: SpotRow) => `${game}:${r[2] as FlopClass}`;
const turnSpot = (game: string) => (r: SpotRow) => `${game}:${(r[3] ?? 'brick') as TurnClass}`;

const RIVER_IP = /^x-b0-c-..-x-b0-c-..-x$/;
const TURN_IP = /^x-b0-c-..-x$/;
const RIVER_FACING = /^x-b0-c-..-x-b0-c-..-x-b[01]$/;

const amount = (n: SolvedNode) => Math.abs(n.bets[1] - n.bets[0]);

let manifestCache: Manifest | null = null;
/** Seat names and stack for the question's own scenario. */
function namesOf(q: PostflopQ) {
  const sc = manifestCache?.scenarios[scenOf(q.key)];
  return { ip: sc?.ip ?? 'IP', oop: sc?.oop ?? 'OOP', stack: sc?.stack_bb ?? 100 };
}

function makeGame(cfg: Cfg, heroSeat: 'ip' | 'oop', keys: { key: string; label: string }[]): GameImpl<PostflopQ> {
  const seats = (q: PostflopQ) => {
    const nm = namesOf(q);
    return heroSeat === 'ip' ? { hero: nm.ip, vill: nm.oop, stack: nm.stack } : { hero: nm.oop, vill: nm.ip, stack: nm.stack };
  };
  return {
    keys,
    async make(ctx) {
      manifestCache = (await loadManifest()) ?? manifestCache;
      return pickNode(cfg, ctx) as Promise<PostflopQ>;
    },
    judge(q, a) {
      return judgePostflop(q, a, seats(q));
    },
    View(props) {
      return <PostflopView {...props} cfg={cfg} names={seats(props.q)} />;
    },
    serialize: (q) => ({ file: q.file, key: q.key, spot: q.spot, heroIdx: q.heroIdx, offered: q.offered }),
    restore: async (d) => {
      const x = d as { file: string; key: string; spot: string; heroIdx: number; offered: number[] };
      const m = await loadManifest();
      manifestCache = m ?? manifestCache;
      try {
        const node = await loadNode(x.file);
        return { ...x, node, meta: m ? metaLine(m.scenarios[scenOf(x.key)], node) : '' };
      } catch {
        return null;
      }
    },
    available: async () => {
      const m = await loadManifest();
      return m ? [...new Set(m.spots.filter((r) => cfg.scenarios.includes(scenOf(r[0])) && cfg.line(r[0].split('/')[2])).map(cfg.spotOf))] : [];
    },
  };
}

const flopStory = (ip: string, oop: string, pre: string) => () => `${pre} Flop: ${oop} checks to you (${ip}).`;

const OPEN_SEAT: Record<string, string> = { utg: 'under the gun', hj: 'from the hijack', co: 'from the cutoff', btn: 'on the button' };

/** One c-bet game: the opener is BTN, CO, HJ or UTG, picked at random. */
export const btnVsBbFlop = makeGame(
  {
    game: 'btn-vs-bb-flop', scenarios: ['btn-bb-srp', 'co-bb-srp', 'hj-bb-srp', 'utg-bb-srp'], line: (l) => l === 'x', hero: 'ip', spotOf: flopSpot('btn-vs-bb-flop'),
    story: (n) => `You open ${OPEN_SEAT[n.scenario.split('-')[0]] ?? ''} to 2.5bb, the big blind calls. Flop: BB checks to you.`,
    speech: () => 'Check',
  },
  'ip', [{ key: '1', label: 'Check' }, { key: '2', label: 'Bet 33%' }, { key: '3', label: 'Bet 75%' }],
);
export const huCbet = makeGame(
  {
    game: 'hu-cbet', scenarios: ['hu-srp'], line: (l) => l === 'x', hero: 'ip', spotOf: flopSpot('hu-cbet'),
    story: () => 'Heads-up. You raise the button to 2.5bb, the big blind calls. Flop: BB checks to you.',
    speech: () => 'Check',
  },
  'ip', [{ key: '1', label: 'Check' }, { key: '2', label: 'Bet 33%' }, { key: '3', label: 'Bet 75%' }],
);
export const huDefend = makeGame(
  {
    game: 'hu-defend', scenarios: ['hu-srp'], line: (l) => l === 'x-b0' || l === 'x-b1', hero: 'oop', spotOf: flopSpot('hu-defend'),
    story: (n) => `Heads-up. The button raises 2.5bb, you call in the big blind and check. The button bets ${amount(n)}bb.`,
    speech: (n) => `Bet ${amount(n)}bb`,
  },
  'oop', [{ key: '1 / F', label: 'Fold' }, { key: '2', label: 'Call' }, { key: '3 / R', label: 'Raise' }],
);
export const threeBetPotFlop = makeGame(
  { game: '3bet-pot-flop', scenarios: ['btn-co-3bp'], line: (l) => l === 'x', hero: 'ip', spotOf: flopSpot('3bet-pot-flop'), story: flopStory('BTN', 'CO', 'The cutoff opens 2.5bb, you 3-bet to 7.5bb on the button, the cutoff calls.'), speech: () => 'Check' },
  'ip', [{ key: '1', label: 'Check' }, { key: '2', label: 'Bet 25%' }, { key: '3', label: 'Bet 50%' }],
);
export const bbVsCbet = makeGame(
  {
    game: 'bb-vs-cbet', scenarios: ['btn-bb-srp'], line: (l) => l === 'x-b0' || l === 'x-b1', hero: 'oop', spotOf: flopSpot('bb-vs-cbet'),
    story: (n) => `The button opens 2.5bb, you call in the big blind and check. The button bets ${amount(n)}bb.`,
    speech: (n) => `Bet ${amount(n)}bb`,
  },
  'oop', [{ key: '1 / F', label: 'Fold' }, { key: '2', label: 'Call' }, { key: '3 / R', label: 'Raise' }],
);
export const barrelOrGiveUp = makeGame(
  {
    game: 'barrel-or-give-up', scenarios: ['btn-bb-srp'], line: (l) => TURN_IP.test(l), hero: 'ip', spotOf: turnSpot('barrel-or-give-up'),
    story: (n) => `Flop: BB checks, you bet 33%, BB calls. Turn ${n.board[3]}: BB checks.`, speech: () => 'Check',
  },
  'ip', [{ key: '1', label: 'Check' }, { key: '2', label: 'Bet 50%' }, { key: '3', label: 'Bet 125%' }],
);
export const riverBluff = makeGame(
  {
    game: 'river-bluff-or-check', scenarios: ['btn-bb-srp'], line: (l) => RIVER_IP.test(l), hero: 'ip', spotOf: turnSpot('river-bluff-or-check'),
    hand: (eq) => eq < 0.3,
    story: (n) => `Flop: you bet 33%, BB calls. Turn ${n.board[3]}: you bet 50%, BB calls. River ${n.board[4]}: BB checks.`, speech: () => 'Check',
  },
  'ip', [{ key: '1', label: 'Check' }, { key: '2', label: 'Bet 75%' }, { key: '3', label: 'Bet 150%' }],
);
export const bluffCatcher = makeGame(
  {
    game: 'bluff-catcher', scenarios: ['btn-bb-srp'], line: (l) => RIVER_FACING.test(l), hero: 'oop',
    spotOf: (r) => `bluff-catcher:${r[0].endsWith('b0') ? '75' : '150'}`,
    hand: (eq) => eq > 0.12 && eq < 0.8,
    offer: (n) => n.actions.map((a, i) => (a.t === 'fold' || a.t === 'call' ? i : -1)).filter((i) => i >= 0),
    story: (n) => `You defended the big blind and called a flop and a turn bet. River ${n.board[4]}: you check, the button bets ${amount(n)}bb.`,
    speech: (n) => `Bet ${amount(n)}bb`,
  },
  'oop', [{ key: '1 / F', label: 'Fold' }, { key: '2 / C', label: 'Call' }],
);

export const POSTFLOP_LABELS = { FLOP_CLASS_LABEL, TURN_CLASS_LABEL };
