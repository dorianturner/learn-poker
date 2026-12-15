// Scores an imported hand: each hero decision is matched to the nearest chart
// (preflop) or solved spot (flop) and scored like the matching game.
import { parseCards, rankOf, suitOf, type Card } from '@/lib/poker/cards';
import { classOf, combosOf, type Range } from '@/lib/poker/range';
import { CHARTS, chartById, strategyFor, actionRange } from '@/lib/poker/preflop';
import { evaluate } from '@/lib/poker/eval';
import { flopClass } from '@/lib/poker/texture';
import { loadManifest, loadNode, type Manifest, type SolvedNode } from '@/lib/solutions';
import { MISTAKE_EV } from '@/lib/scoring';
import { firstSolved, type Scenario } from '@/content/solved';
import { gameById } from '@/content/curriculum';
import type { SavedPostflop } from '@/lib/games/postflop';
import type { HHHand } from './parse';

export interface ScoredDecision {
  street: string;
  text: string;
  game: string;
  spot: string;
  action: string;
  evLost: number | null;
  correct: boolean | null;
  note: string;
  detail?: unknown;
}
export interface ReviewedHand {
  id: string;
  date: string;
  heroSeat: string;
  cards: string[];
  board: string[];
  netBb: number;
  decisions: ScoredDecision[];
  unmatched: string[];
}

const chartExists = (id: string) => CHARTS.some((c) => c.id === id);
const scaleFor = (pot: number) => pot * 0.25;

function preflopActionName(kind: string, raisesBefore: number) {
  if (kind === 'fold') return 'fold';
  if (kind === 'call' || kind === 'check') return 'call';
  return raisesBefore === 0 ? 'raise' : raisesBefore === 1 ? '3bet' : raisesBefore === 2 ? '4bet' : '5bet';
}

/** Percentile of a hand's made strength within a set of combos on a board (0 worst, 1 best). */
function strengthPct(hand: Card[], board: Card[], combos: { cards: Card[]; w: number }[]) {
  const v = evaluate([...hand, ...board]);
  let below = 0, tot = 0;
  for (const c of combos) {
    if (c.cards.some((x) => hand.includes(x) || board.includes(x))) continue;
    const u = evaluate([...c.cards, ...board]);
    below += c.w * (u < v ? 1 : u === v ? 0.5 : 0);
    tot += c.w;
  }
  return tot ? below / tot : 0.5;
}

function rangeCombos(r: Range) {
  const out: { cards: Card[]; w: number }[] = [];
  for (const [hc, w] of Object.entries(r)) if (w > 0) for (const c of combosOf(hc)) out.push({ cards: c, w });
  return out;
}

function flopDistance(a: Card[], b: Card[]) {
  const ra = a.map(rankOf).sort((x, y) => y - x), rb = b.map(rankOf).sort((x, y) => y - x);
  const pattern = (c: Card[]) => new Set(c.map(suitOf)).size;
  return (flopClass(a) === flopClass(b) ? 0 : 10) + ra.reduce((s, r, i) => s + Math.abs(r - rb[i]), 0) + (pattern(a) === pattern(b) ? 0 : 3);
}

function nearestFlop(m: Manifest, scenario: string, flop: Card[]) {
  const cands = m.flops.filter((f) => f.scenario === scenario);
  let best = cands[0], bd = Infinity;
  for (const f of cands) {
    const d = flopDistance(flop, parseCards(f.flop));
    if (d < bd) {
      bd = d;
      best = f;
    }
  }
  return best;
}

/** In the solved node, the hero combo whose strength percentile is closest to the real hand's. */
function mapCombo(n: SolvedNode, pct: number) {
  const board = n.board.map((c) => parseCards(c)[0]);
  const combos = n.hero.hands.map((h, i) => ({ cards: parseCards(h), w: n.hero.w[i] }));
  let bi = 0, bd = Infinity;
  combos.forEach((c, i) => {
    if (c.w <= 0) return;
    const d = Math.abs(strengthPct(c.cards, board, combos) - pct);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  return bi;
}

function nearestAction(n: SolvedNode, kind: string, pctOfPot: number | null): number {
  const idx = (t: string) => n.actions.findIndex((a) => a.t === t);
  if (kind === 'fold') return idx('fold');
  if (kind === 'check') return idx('check');
  if (kind === 'call') return idx('call');
  const sized = n.actions.map((a, i) => ({ a, i })).filter(({ a }) => a.t === 'bet' || a.t === 'raise' || a.t === 'allin');
  if (!sized.length) return -1;
  if (pctOfPot === null || sized.length === 1) return sized[0].i;
  return sized.reduce((b, x) => (Math.abs((x.a.pct ?? 200) - pctOfPot) < Math.abs((b.a.pct ?? 200) - pctOfPot) ? x : b)).i;
}

/**
 * Postflop matching for imports. Each seat pair lists its preferred scenario first and
 * stand-ins after it: until HJ and UTG vs BB are solved, the cutoff solve is the closest.
 * Only solved scenarios are used (content/solved.ts).
 */
const POSTFLOP_MAP: { prefs: Scenario[]; ip: string[]; oop: string; game: (heroIp: boolean) => string | null }[] = [
  { prefs: ['btn-bb-srp'], ip: ['BTN'], oop: 'BB', game: (ip) => (ip ? 'btn-vs-bb-flop' : 'bb-vs-cbet') },
  // C-bet or check (btn-vs-bb-flop) covers every opener against the big blind
  { prefs: ['co-bb-srp'], ip: ['CO'], oop: 'BB', game: (ip) => (ip ? 'btn-vs-bb-flop' : null) },
  { prefs: ['hj-bb-srp', 'co-bb-srp'], ip: ['HJ'], oop: 'BB', game: (ip) => (ip ? 'btn-vs-bb-flop' : null) },
  { prefs: ['utg-bb-srp', 'hj-bb-srp', 'co-bb-srp'], ip: ['UTG'], oop: 'BB', game: (ip) => (ip ? 'btn-vs-bb-flop' : null) },
];
/** Heads-up tables: the button (small blind) raised and the big blind called. */
const HU_POSTFLOP = { prefs: ['hu-srp'] as Scenario[], ip: ['BTN'], oop: 'BB', game: (ip: boolean) => (ip ? 'hu-cbet' : 'hu-defend') };

/** The heads-up chart for the hero's decision, from the raises so far (see solve-hu.ts). */
function huChartFor(seat: string, raises: number, limped: boolean, opened: boolean, threeBet: boolean, facingShove = false): string | null {
  const btn = seat === 'BTN';
  if (facingShove && !btn && raises === 2 && limped && opened) return 'hu-bb-vs-iso-jam';
  if (facingShove && !btn && raises === 3 && !limped && threeBet) return 'hu-bb-vs-4bet-jam';
  if (raises === 0) return btn ? 'hu-sb-open' : 'hu-bb-vs-limp';
  if (raises === 1) return btn ? (limped ? 'hu-sb-vs-iso' : null) : limped ? null : 'hu-bb-vs-open';
  if (raises === 2) return btn && !limped && opened ? 'hu-sb-vs-3bet' : !btn && limped && opened ? 'hu-bb-vs-limp-3bet' : null;
  if (raises === 3) return !btn && !limped && threeBet ? 'hu-bb-vs-4bet' : btn && limped && threeBet ? 'hu-sb-vs-limp-jam' : null;
  if (raises === 4) return btn && !limped ? 'hu-sb-vs-5bet' : null;
  return null;
}
let HU_EV: { classes: string[]; ev: Record<string, Record<string, number[]>> } | null = null;
async function huEv() {
  HU_EV ??= (await import('@/data/preflop/hu-ev.json')).default as unknown as typeof HU_EV;
  return HU_EV!;
}

export async function scoreHand(h: HHHand): Promise<ReviewedHand> {
  const out: ScoredDecision[] = [];
  const unmatched: string[] = [];
  const cards = h.heroCards.map((c) => parseCards(c)[0]);
  const hc = classOf(cards[0], cards[1]);
  const seatOf = (name: string) => h.players.find((p) => p.name === name)?.position ?? '?';

  // ---------- preflop ----------
  let raises = 0, opener = '', threeBettor = '', heroOpened = false, heroThreeBet = false, pot = 0;
  const headsUp = h.players.length === 2;
  let buttonLimped = false, lastRaiseTo = 0;
  const pre = h.actions.filter((a) => a.street === 'preflop');
  for (const a of pre) {
    if (headsUp && a.player === h.hero && a.kind !== 'post') {
      const text = `Preflop: ${a.kind === 'raise' ? `raise to ${a.to.toFixed(1)}bb` : a.kind}`;
      const chartId = huChartFor(h.heroSeat, raises, buttonLimped, heroOpened, heroThreeBet, lastRaiseTo >= 50);
      const table = chartId ? (await huEv()).ev[chartId] : undefined;
      if (chartId && table) {
        const labels = Object.keys(table);
        const passive = labels.find((l) => l === 'call' || l === 'check' || l === 'limp') ?? 'call';
        const aggressive = labels.find((l) => !['fold', 'call', 'check', 'limp'].includes(l)) ?? 'raise';
        const shove = a.kind === 'raise' && a.to >= 50 && labels.includes('allin') ? 'allin' : null;
        const act = a.kind === 'fold' ? 'fold' : a.kind === 'call' || a.kind === 'check' ? passive : shove ?? aggressive;
        const i = HU_EV!.classes.indexOf(hc);
        const evs = labels.map((l) => table[l][i]);
        const lost = Math.max(0, Math.max(...evs) - (table[act]?.[i] ?? Math.max(...evs)));
        const chart = chartById(chartId);
        const s = strategyFor(chart, hc);
        out.push({
          street: 'preflop', text, game: 'hu-preflop', spot: `hu-preflop:${chartId.slice(3)}`, action: act, evLost: lost, correct: null,
          note: `${chart.title}: ${hc} ${Object.entries(s).filter(([, f]) => f > 0.01).map(([k, f]) => `${k} ${Math.round(f * 100)}%`).join(', ')}. EV from the heads-up preflop solve.`,
          detail: lost >= MISTAKE_EV ? { q: { id: chartId, hc, cards }, answer: act } : undefined,
        });
      } else unmatched.push(`${text} (no heads-up chart for this line)`);
      if (a.kind === 'raise' && raises === 0) heroOpened = true;
      if (a.kind === 'raise' && raises === 1) heroThreeBet = true;
      if (a.kind === 'fold') break;
    } else if (a.player === h.hero && a.kind !== 'post') {
      const name = preflopActionName(a.kind, raises);
      let chartId = '', game = '', spot = '';
      if (raises === 0 && h.heroSeat !== 'BB') {
        chartId = `rfi-${h.heroSeat.toLowerCase()}`;
        game = 'open-or-fold';
        spot = `open-or-fold:${h.heroSeat}`;
      } else if (raises === 1 && h.heroSeat === 'BB' && opener) {
        chartId = `bb-vs-${opener.toLowerCase()}`;
        game = 'defend-or-fold';
        spot = `defend-or-fold:${opener}`;
      } else if (raises === 1 && opener) {
        chartId = `${h.heroSeat.toLowerCase()}-vs-${opener.toLowerCase()}`;
        game = '3bet-ladder';
        spot = '3bet-ladder:vs-open';
      } else if (raises === 2 && heroOpened) {
        const exact = `${h.heroSeat.toLowerCase()}-vs-${threeBettor.toLowerCase()}-3bet`;
        chartId = chartExists(exact) ? exact : `${h.heroSeat.toLowerCase()}-vs-3bet`;
        game = '3bet-ladder';
        spot = '3bet-ladder:vs-3bet';
      } else if (raises === 3 && heroThreeBet) {
        const exact = `${h.heroSeat.toLowerCase()}-vs-${opener.toLowerCase()}-4bet`;
        chartId = chartExists(exact) ? exact : 'vs-4bet';
        game = '3bet-ladder';
        spot = '3bet-ladder:vs-4bet';
      }
      const text = `Preflop: ${a.kind === 'raise' ? `raise to ${a.to.toFixed(1)}bb` : a.kind}`;
      if (chartId && chartExists(chartId)) {
        const chart = chartById(chartId);
        const s = strategyFor(chart, hc);
        // the chart's key for this action: a raise the chart sizes as a shove is its all-in
        const keys = Object.keys(chart.actions);
        const act = name === 'fold' || name === 'call' ? name
          : keys.includes(name) && !(a.to >= 50 && keys.includes('allin')) ? name
          : keys.includes('allin') ? 'allin' : keys.find((k) => k !== 'call') ?? name;
        const freq = s[act] ?? 0;
        const max = Math.max(...Object.values(s));
        if (game === '3bet-ladder' && chart.aggregate) {
          const ev = Math.max(0, (max - freq) * scaleFor(Math.max(pot, 1.5)));
          out.push({ street: 'preflop', text, game, spot, action: act, evLost: ev, correct: null, note: `${chart.title}: ${hc} ${Object.entries(s).filter(([, f]) => f > 0.01).map(([k, f]) => `${k} ${Math.round(f * 100)}%`).join(', ')}. EV loss estimated from the chart.` });
        } else {
          const ok = freq >= max - 0.15;
          out.push({
            street: 'preflop', text, game, spot, action: act, evLost: null, correct: ok,
            note: `${chart.title}: ${hc} ${Object.entries(s).filter(([, f]) => f > 0.01).map(([k, f]) => `${k} ${Math.round(f * 100)}%`).join(', ')}`,
            detail: ok ? undefined : { q: game === 'open-or-fold' ? { seat: h.heroSeat, hc, cards, spot } : game === 'defend-or-fold' ? { opener, hc, cards, spot } : { sid: chartId, hc, cards }, answer: act },
          });
        }
      } else unmatched.push(`${text} (no chart for this preflop line)`);
      if (a.kind === 'raise' && raises === 0) heroOpened = true;
      if (a.kind === 'raise' && raises === 1) heroThreeBet = true;
      if (a.kind === 'fold') break;
    }
    if (headsUp && raises === 0 && a.kind === 'call' && seatOf(a.player) === 'BTN') buttonLimped = true;
    if (a.kind === 'raise') {
      raises++;
      lastRaiseTo = a.to;
      if (raises === 1) opener = seatOf(a.player);
      if (raises === 2) threeBettor = seatOf(a.player);
    }
    pot += a.amount;
  }

  // ---------- flop (heads-up single-raised pots) ----------
  const flopActs = h.actions.filter((a) => a.street === 'flop');
  const inFlop = new Set(flopActs.map((a) => a.player));
  const heroFlop = flopActs.filter((a) => a.player === h.hero);
  if (h.board.length >= 3 && heroFlop.length && inFlop.size === 2 && raises === 1) {
    const villain = [...inFlop].find((p) => p !== h.hero)!;
    const vSeat = seatOf(villain);
    const POST: Record<string, number> = { SB: 0, BB: 1, UTG: 2, HJ: 3, CO: 4, BTN: 5 };
    const heroIp = (POST[h.heroSeat] ?? 0) > (POST[vSeat] ?? 0);
    const ipSeat = heroIp ? h.heroSeat : vSeat, oopSeat = heroIp ? vSeat : h.heroSeat;
    const map = headsUp ? (buttonLimped ? undefined : HU_POSTFLOP) : POSTFLOP_MAP.find((m) => m.ip.includes(ipSeat) && m.oop === oopSeat);
    const scenario = map ? firstSolved(map.prefs) : null;
    const game = map?.game(heroIp) ?? null;
    const m = await loadManifest();
    if (map && scenario && game && gameById(game) && m) {
      const flop = h.board.slice(0, 3).map((c) => parseCards(c)[0]);
      const near = nearestFlop(m, scenario, flop);
      const first = flopActs[0];
      let line: string | null = null;
      let heroAct = heroFlop[0];
      if (!heroIp && heroOpened && first.player === h.hero) line = 'r'; // out-of-position raiser acts first
      else if (heroIp && first.player === villain && first.kind === 'check') line = 'x';
      else if (!heroIp && first.player === h.hero && first.kind === 'check') {
        const vb = flopActs.find((a) => a.player === villain && a.kind === 'bet');
        heroAct = flopActs.find((a, i) => a.player === h.hero && i > flopActs.indexOf(vb!))!;
        if (vb && heroAct) {
          const pctBet = (100 * vb.amount) / pot;
          line = pctBet < 54 ? 'x-b0' : 'x-b1';
        }
      }
      const row = line ? m.spots.find((r) => r[0] === `${scenario}/${near.flop}/${line}`) : null;
      if (row && heroAct) {
        const node = await loadNode(row[1]);
        const heroRange = headsUp
          ? heroOpened ? actionRange(chartById('hu-sb-open'), 'raise') : actionRange(chartById('hu-bb-vs-open'), 'call')
          : heroOpened
            ? actionRange(chartById(`rfi-${h.heroSeat.toLowerCase()}`), 'raise')
            : actionRange(chartById(`${h.heroSeat.toLowerCase()}-vs-${opener.toLowerCase()}`), 'call');
        const pct = strengthPct(cards, flop, rangeCombos(heroRange));
        const heroIdx = mapCombo(node, pct);
        const sizePct = heroAct.kind === 'bet' ? (100 * heroAct.amount) / pot : null;
        const ai = nearestAction(node, heroAct.kind, sizePct);
        if (ai >= 0) {
          const ev = node.hero.ev[heroIdx];
          const lost = Math.max(0, Math.max(...ev) - ev[ai]);
          const spot = `${game}:${near.flopClass}`;
          const mapped = node.hero.hands[heroIdx];
          out.push({
            street: 'flop', text: `Flop ${h.board.slice(0, 3).join(' ')}: ${heroAct.kind}${heroAct.kind === 'bet' ? ` ${heroAct.amount.toFixed(1)}bb` : ''}`, game, spot,
            action: node.actions[ai].label, evLost: lost, correct: null,
            note: `Matched to the nearest solved spot: ${scenario}${scenario !== map.prefs[0] ? ` (standing in for ${map.prefs[0]}, not solved yet)` : ''} on ${near.flop} (${near.flopClass}), playing ${mapped} as the hand of the same strength in range (${Math.round(pct * 100)}th percentile). Approximate.`,
            detail: lost >= MISTAKE_EV ? { q: { v: 2, key: row[0], hand: mapped, spot } satisfies SavedPostflop, answer: ai } : undefined,
          });
        }
      } else unmatched.push('Flop: no solved spot for this line');
    } else unmatched.push(`Flop: ${ipSeat} vs ${oopSeat} single-raised pots are not solved yet`);
  } else if (h.board.length >= 3 && heroFlop.length) {
    unmatched.push(raises !== 1 ? 'Flop: only single-raised pots are matched from imports' : 'Flop: multiway pots are out of scope');
  }
  const later = h.actions.filter((a) => (a.street === 'turn' || a.street === 'river') && a.player === h.hero && a.kind !== 'post');
  if (later.length) unmatched.push(`${later.length} turn/river decision${later.length > 1 ? 's' : ''}: review them by hand (not matched in this version)`);

  return { id: h.id, date: h.date, heroSeat: h.heroSeat, cards: h.heroCards, board: h.board, netBb: h.heroNetBb, decisions: out, unmatched };
}
