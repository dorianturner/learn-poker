// Every preflop decision a seat can face, built on the solved charts. One
// Situation = one chart: who acts, the story, the pot, the price, and which
// ranges got there. The chart browser, the seat games and the explainer read this.
import { chartById, strategyFor } from './preflop';
import { ALL_CLASSES, type Range } from './range';

export type Seat6 = 'UTG' | 'HJ' | 'CO' | 'BTN' | 'SB' | 'BB';
export const SEATS6: Seat6[] = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
export type HuSeat = 'HU-BTN' | 'HU-BB';
export type SeatKey = Seat6 | HuSeat;
export const SEAT_KEYS: SeatKey[] = [...SEATS6, 'HU-BTN', 'HU-BB'];

export type Group = 'open' | 'vs-open' | 'vs-3bet' | 'vs-4bet';
export const GROUP_LABEL: Record<Group, string> = { open: 'First in', 'vs-open': 'Facing an open', 'vs-3bet': 'Facing a 3-bet', 'vs-4bet': 'Facing a 4-bet' };

/** One step of a line: the hands that took `action` in `chart`. */
export interface Step { chart: string; action: string }

export interface Situation {
  id: string; // chart id
  table: '6max' | 'hu';
  seat: SeatKey;
  group: Group;
  hero: string; // seat name used in sentences
  villain: string | null;
  /** short label for chips: "vs BTN open" */
  label: string;
  /** the story, as the player sees it */
  line: string;
  /** pot when the hero acts */
  pot: number;
  /** chips to call (0 when nothing to call) */
  toCall: number;
  /** pot after a call */
  potIfCall: number;
  /** action keys in button order: passive first, raise last */
  actions: string[];
  /** button labels with sizes */
  sizes: Record<string, string>;
  /** how the hero's hand got here (empty: every hand) */
  reach: Step[];
  /** the villain's range at this decision */
  villainRange: Step[];
  /** the villain's reply if the hero raises: that chart, and how the villain reached it */
  response: { chart: string; reach: Step[] } | null;
  /** postflop position, if known */
  heroIP: boolean | null;
  /** players still to act behind a first-in raise */
  behind: Seat6[];
}

// Sizes match scripts/preflop/solve.ts: open 2.5bb (SB 3bb); 3-bet 3x in position,
// 4x out of position; 4-bet 2.2x; then all-in for 100bb.
export const POST_RANK: Record<string, number> = { SB: 0, BB: 1, UTG: 2, HJ: 3, CO: 4, BTN: 5 };
export const openOf = (seat: string) => (seat === 'SB' ? 3 : 2.5);
export const threeBetTo = (tb: string, opener: string) => (POST_RANK[tb] > POST_RANK[opener] ? 3 : 4) * openOf(opener);
export const fourBetTo = (t3: number) => Math.round(2.2 * t3 * 2) / 2;
const posted = (seat: string) => (seat === 'SB' ? 0.5 : seat === 'BB' ? 1 : 0);
/** Blinds posted by seats other than the two players (dead money). */
export const deadMoney = (a: string, b: string) => (a !== 'SB' && b !== 'SB' ? 0.5 : 0) + (a !== 'BB' && b !== 'BB' ? 1 : 0);
const lc = (s: string) => s.toLowerCase();
const r1 = (x: number) => Math.round(x * 10) / 10;
const NAME: Record<string, string> = { UTG: 'UTG', HJ: 'hijack', CO: 'cutoff', BTN: 'button', SB: 'small blind', BB: 'big blind' };
export const seatName = (s: string) => NAME[s] ?? s;

function open(seat: Seat6): Situation {
  const o = openOf(seat);
  return {
    id: `rfi-${lc(seat)}`, table: '6max', seat, group: 'open', hero: seat, villain: null,
    label: 'Open', line: `It folds to you in the ${seat === 'SB' ? 'small blind' : seat}.`,
    pot: 1.5, toCall: 0, potIfCall: 1.5, actions: ['fold', 'raise'], sizes: { raise: `Raise ${o}bb` },
    reach: [], villainRange: [], response: null, heroIP: seat === 'BTN' ? true : seat === 'SB' ? false : null,
    behind: SEATS6.slice(SEATS6.indexOf(seat) + 1),
  };
}

function vsOpen(hero: Seat6, opener: Seat6): Situation {
  const o = openOf(opener);
  const t3 = threeBetTo(hero, opener);
  const between = SEATS6.slice(SEATS6.indexOf(opener) + 1, SEATS6.indexOf(hero)).filter((s) => s !== 'SB' && s !== 'BB');
  return {
    id: `${lc(hero)}-vs-${lc(opener)}`, table: '6max', seat: hero, group: 'vs-open', hero, villain: opener,
    label: `vs ${opener} open`,
    line: `The ${opener === 'SB' ? 'small blind' : opener} opens to ${o}bb${between.length ? `, ${between.join(' and ')} fold${between.length === 1 ? 's' : ''}` : ''}. You are in the ${hero === 'SB' ? 'small blind' : hero === 'BB' ? 'big blind' : hero}.`,
    pot: r1(o + (opener !== 'SB' ? 0.5 : 0) + 1), toCall: r1(o - posted(hero)), potIfCall: r1(2 * o + deadMoney(opener, hero)),
    actions: ['fold', 'call', '3bet'], sizes: { call: `Call ${r1(o - posted(hero))}bb`, '3bet': `3-bet ${t3}bb` },
    reach: [], villainRange: [{ chart: `rfi-${lc(opener)}`, action: 'raise' }],
    response: { chart: `${lc(opener)}-vs-${lc(hero)}-3bet`, reach: [{ chart: `rfi-${lc(opener)}`, action: 'raise' }] },
    heroIP: POST_RANK[hero] > POST_RANK[opener], behind: [],
  };
}

function vs3bet(hero: Seat6, tb: Seat6): Situation {
  const o = openOf(hero);
  const t3 = threeBetTo(tb, hero);
  const t4 = fourBetTo(t3);
  return {
    id: `${lc(hero)}-vs-${lc(tb)}-3bet`, table: '6max', seat: hero, group: 'vs-3bet', hero, villain: tb,
    label: `vs ${tb} 3-bet`, line: `You open to ${o}bb from the ${hero === 'SB' ? 'small blind' : hero}. The ${tb === 'SB' ? 'small blind' : tb === 'BB' ? 'big blind' : tb} 3-bets to ${t3}bb.`,
    pot: r1(o + t3 + deadMoney(hero, tb)), toCall: r1(t3 - o), potIfCall: r1(2 * t3 + deadMoney(hero, tb)),
    actions: ['fold', 'call', '4bet'], sizes: { call: `Call ${r1(t3 - o)}bb`, '4bet': `4-bet ${t4}bb` },
    reach: [{ chart: `rfi-${lc(hero)}`, action: 'raise' }], villainRange: [{ chart: `${lc(tb)}-vs-${lc(hero)}`, action: '3bet' }],
    response: { chart: `${lc(tb)}-vs-${lc(hero)}-4bet`, reach: [{ chart: `${lc(tb)}-vs-${lc(hero)}`, action: '3bet' }] },
    heroIP: POST_RANK[hero] > POST_RANK[tb], behind: [],
  };
}

function vs4bet(hero: Seat6, opener: Seat6): Situation {
  const t3 = threeBetTo(hero, opener);
  const t4 = fourBetTo(t3);
  return {
    id: `${lc(hero)}-vs-${lc(opener)}-4bet`, table: '6max', seat: hero, group: 'vs-4bet', hero, villain: opener,
    label: `vs ${opener} 4-bet`, line: `The ${opener === 'SB' ? 'small blind' : opener} opens, you 3-bet to ${t3}bb from the ${hero === 'SB' ? 'small blind' : hero === 'BB' ? 'big blind' : hero}. The ${opener === 'SB' ? 'small blind' : opener} 4-bets to ${t4}bb.`,
    pot: r1(t3 + t4 + deadMoney(hero, opener)), toCall: r1(t4 - t3), potIfCall: r1(2 * t4 + deadMoney(hero, opener)),
    actions: ['fold', 'call', '5bet'], sizes: { call: `Call ${r1(t4 - t3)}bb`, '5bet': 'All-in 100bb' },
    reach: [{ chart: `${lc(hero)}-vs-${lc(opener)}`, action: '3bet' }],
    villainRange: [{ chart: `rfi-${lc(opener)}`, action: 'raise' }, { chart: `${lc(opener)}-vs-${lc(hero)}-3bet`, action: '4bet' }],
    response: null, heroIP: POST_RANK[hero] > POST_RANK[opener], behind: [],
  };
}

const before = (s: Seat6) => SEATS6.slice(0, SEATS6.indexOf(s)).filter((x) => x !== 'BB');
const after = (s: Seat6) => SEATS6.slice(SEATS6.indexOf(s) + 1);

function sixMax(seat: Seat6): Situation[] {
  return [
    ...(seat === 'BB' ? [] : [open(seat)]),
    ...before(seat).map((o) => vsOpen(seat, o)),
    ...(seat === 'BB' ? [] : after(seat).map((t) => vs3bet(seat, t))),
    ...before(seat).map((o) => vs4bet(seat, o)),
  ];
}

// Heads-up: the button is the small blind. Sizes match scripts/preflop/solve-hu.ts:
// open 2.5bb or limp, iso-raise 4bb, 3-bet 10bb, 4-bet 22bb, then all-in.
const hu = (s: Omit<Situation, 'table' | 'behind'>): Situation => ({ ...s, table: 'hu', behind: [] });
const OPEN: Step = { chart: 'hu-sb-open', action: 'raise' };
const LIMP: Step = { chart: 'hu-sb-open', action: 'limp' };
const HU: Situation[] = [
  hu({ id: 'hu-sb-open', seat: 'HU-BTN', group: 'open', hero: 'button', villain: 'big blind', label: 'First in', line: 'Heads-up. You are on the button (small blind). You act first.', pot: 1.5, toCall: 0.5, potIfCall: 2, actions: ['fold', 'limp', 'raise'], sizes: { limp: 'Limp 1bb', raise: 'Raise 2.5bb' }, reach: [], villainRange: [], response: { chart: 'hu-bb-vs-open', reach: [] }, heroIP: true }),
  hu({ id: 'hu-bb-vs-limp', seat: 'HU-BB', group: 'vs-open', hero: 'big blind', villain: 'button', label: 'vs a limp', line: 'Heads-up. The button limps. You are in the big blind.', pot: 2, toCall: 0, potIfCall: 2, actions: ['check', 'raise'], sizes: { raise: 'Raise 4bb' }, reach: [], villainRange: [LIMP], response: { chart: 'hu-sb-vs-iso', reach: [LIMP] }, heroIP: false }),
  hu({ id: 'hu-bb-vs-open', seat: 'HU-BB', group: 'vs-open', hero: 'big blind', villain: 'button', label: 'vs a raise', line: 'Heads-up. The button raises to 2.5bb. You are in the big blind.', pot: 3.5, toCall: 1.5, potIfCall: 5, actions: ['fold', 'call', '3bet'], sizes: { call: 'Call 1.5bb', '3bet': '3-bet 10bb' }, reach: [], villainRange: [OPEN], response: { chart: 'hu-sb-vs-3bet', reach: [OPEN] }, heroIP: false }),
  hu({ id: 'hu-sb-vs-iso', seat: 'HU-BTN', group: 'vs-3bet', hero: 'button', villain: 'big blind', label: 'Limp, then a raise', line: 'Heads-up. You limp the button. The big blind raises to 4bb.', pot: 5, toCall: 3, potIfCall: 8, actions: ['fold', 'call', '3bet'], sizes: { call: 'Call 3bb', '3bet': '3-bet 10bb' }, reach: [LIMP], villainRange: [{ chart: 'hu-bb-vs-limp', action: 'raise' }], response: { chart: 'hu-bb-vs-limp-3bet', reach: [{ chart: 'hu-bb-vs-limp', action: 'raise' }] }, heroIP: true }),
  hu({ id: 'hu-sb-vs-3bet', seat: 'HU-BTN', group: 'vs-3bet', hero: 'button', villain: 'big blind', label: 'vs a 3-bet', line: 'Heads-up. You raise the button to 2.5bb. The big blind 3-bets to 10bb.', pot: 12.5, toCall: 7.5, potIfCall: 20, actions: ['fold', 'call', '4bet'], sizes: { call: 'Call 7.5bb', '4bet': '4-bet 22bb' }, reach: [OPEN], villainRange: [{ chart: 'hu-bb-vs-open', action: '3bet' }], response: { chart: 'hu-bb-vs-4bet', reach: [{ chart: 'hu-bb-vs-open', action: '3bet' }] }, heroIP: true }),
  hu({ id: 'hu-bb-vs-limp-3bet', seat: 'HU-BB', group: 'vs-3bet', hero: 'big blind', villain: 'button', label: 'vs a limp-3-bet', line: 'Heads-up. The button limps, you raise to 4bb, the button 3-bets to 10bb.', pot: 14, toCall: 6, potIfCall: 20, actions: ['fold', 'call', 'allin'], sizes: { call: 'Call 6bb', allin: 'All-in 100bb' }, reach: [{ chart: 'hu-bb-vs-limp', action: 'raise' }], villainRange: [LIMP, { chart: 'hu-sb-vs-iso', action: '3bet' }], response: { chart: 'hu-sb-vs-limp-jam', reach: [LIMP, { chart: 'hu-sb-vs-iso', action: '3bet' }] }, heroIP: false }),
  hu({ id: 'hu-bb-vs-4bet', seat: 'HU-BB', group: 'vs-4bet', hero: 'big blind', villain: 'button', label: 'vs a 4-bet', line: 'Heads-up. The button opens, you 3-bet to 10bb, the button 4-bets to 22bb.', pot: 32, toCall: 12, potIfCall: 44, actions: ['fold', 'call', '5bet'], sizes: { call: 'Call 12bb', '5bet': 'All-in 100bb' }, reach: [{ chart: 'hu-bb-vs-open', action: '3bet' }], villainRange: [OPEN, { chart: 'hu-sb-vs-3bet', action: '4bet' }], response: { chart: 'hu-sb-vs-5bet', reach: [OPEN, { chart: 'hu-sb-vs-3bet', action: '4bet' }] }, heroIP: false }),
  hu({ id: 'hu-sb-vs-5bet', seat: 'HU-BTN', group: 'vs-4bet', hero: 'button', villain: 'big blind', label: 'vs a shove after your 4-bet', line: 'Heads-up. You 4-bet to 22bb and the big blind shoves all-in for 100bb.', pot: 122, toCall: 78, potIfCall: 200, actions: ['fold', 'call'], sizes: { call: 'Call 78bb' }, reach: [OPEN, { chart: 'hu-sb-vs-3bet', action: '4bet' }], villainRange: [{ chart: 'hu-bb-vs-open', action: '3bet' }, { chart: 'hu-bb-vs-4bet', action: '5bet' }], response: null, heroIP: true }),
  hu({ id: 'hu-sb-vs-limp-jam', seat: 'HU-BTN', group: 'vs-4bet', hero: 'button', villain: 'big blind', label: 'vs a shove after a limp-3-bet', line: 'Heads-up. You limp, the big blind raises to 4bb, you 3-bet to 10bb, the big blind shoves for 100bb.', pot: 110, toCall: 90, potIfCall: 200, actions: ['fold', 'call'], sizes: { call: 'Call 90bb' }, reach: [LIMP, { chart: 'hu-sb-vs-iso', action: '3bet' }], villainRange: [{ chart: 'hu-bb-vs-limp', action: 'raise' }, { chart: 'hu-bb-vs-limp-3bet', action: 'allin' }], response: null, heroIP: true }),
];

export const SITUATIONS: Situation[] = [...SEATS6.flatMap(sixMax), ...HU];
export const situationById = (id: string) => SITUATIONS.find((s) => s.id === id);
export const situationsFor = (seat: SeatKey) => SITUATIONS.filter((s) => s.seat === seat);

export const SEAT_LABEL: Record<SeatKey, string> = { UTG: 'UTG', HJ: 'HJ', CO: 'CO', BTN: 'BTN', SB: 'SB', BB: 'BB', 'HU-BTN': 'HU button', 'HU-BB': 'HU big blind' };

/** Frequency with which each class reaches the end of a line (product of steps). */
export function lineRange(steps: Step[]): Range {
  const out: Range = {};
  for (const hc of ALL_CLASSES) {
    let w = 1;
    for (const s of steps) w *= strategyFor(chartById(s.chart), hc)[s.action] ?? 0;
    out[hc] = w;
  }
  return out;
}

export const reachOf = (s: Situation): Range => lineRange(s.reach);

/** Share of each action across the hands that reach a situation, combo-weighted. */
export function actionShares(chartId: string, reach: Range): Record<string, number> {
  const c = chartById(chartId);
  const out: Record<string, number> = {};
  let tot = 0;
  for (const hc of ALL_CLASSES) {
    const w = (reach[hc] ?? 0) * (hc.length === 2 ? 6 : hc[2] === 's' ? 4 : 12);
    if (!w) continue;
    tot += w;
    for (const [a, f] of Object.entries(strategyFor(c, hc))) out[a] = (out[a] ?? 0) + w * f;
  }
  for (const a of Object.keys(out)) out[a] = tot ? out[a] / tot : 0;
  return out;
}

/** Share of all 1326 combos that reach a situation. */
export function reachShare(r: Range): number {
  let n = 0;
  for (const hc of ALL_CLASSES) n += (r[hc] ?? 0) * (hc.length === 2 ? 6 : hc[2] === 's' ? 4 : 12);
  return n / 1326;
}

/** Chance that every player behind folds to a first-in raise (card removal ignored). */
export function foldThrough(s: Situation): number {
  const everyone = Object.fromEntries(ALL_CLASSES.map((h) => [h, 1]));
  if (s.table === 'hu') return actionShares('hu-bb-vs-open', everyone).fold ?? 0;
  let p = 1;
  for (const b of s.behind) p *= actionShares(`${lc(b)}-vs-${lc(s.hero)}`, everyone).fold ?? 0;
  return p;
}
