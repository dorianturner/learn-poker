// Every preflop decision a seat can face. One Situation = one chart: who acts,
// the story, the pot, the price, and which ranges got there.
// 6-max decisions come from the imported charts (data/preflop/charts.json, from
// Leakproof); heads-up decisions from the platform's own heads-up solve.
// The chart pages, the preflop games and the explainer read this.
import { CHARTS, chartById, strategyFor, type Chart } from './preflop';
import { ALL_CLASSES, classCombos, type Range } from './range';

export type Seat6 = 'UTG' | 'HJ' | 'CO' | 'BTN' | 'SB' | 'BB';
export const SEATS6: Seat6[] = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
export type HuSeat = 'HU-BTN' | 'HU-BB';
export type SeatKey = Seat6 | HuSeat;
export const SEAT_KEYS: SeatKey[] = [...SEATS6, 'HU-BTN', 'HU-BB'];

export type Group = 'open' | 'vs-open' | 'vs-3bet' | 'vs-4bet' | 'vs-allin';
export const GROUPS: Group[] = ['open', 'vs-open', 'vs-3bet', 'vs-4bet', 'vs-allin'];
export const GROUP_LABEL: Record<Group, string> = { open: 'First in', 'vs-open': 'Facing an open', 'vs-3bet': 'Facing a 3-bet', 'vs-4bet': 'Facing a 4-bet', 'vs-allin': 'Facing an all-in' };

/** One step of a line: the hands that took `action` in `chart`. */
export interface Step { chart: string; action: string }
/** The villain's reply to one of our raises: its chart, and how its hands got there. */
export interface Reply { chart: string; reach: Step[] }

export interface Situation {
  id: string; // chart id
  table: '6max' | 'hu';
  seat: SeatKey;
  group: Group;
  hero: string;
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
  /** chips the hero already has in */
  invested: number;
  /** every standard option, in button order: fold, passive, raise, all-in */
  actions: string[];
  /** button labels with sizes */
  sizes: Record<string, string>;
  /** how the hero's hand got here (heads-up lines; 6-max charts store their reach) */
  reach: Step[];
  /** the villain's range at this decision */
  villainRange: Step[];
  /** the villain's reply to each of our raises */
  replies: Record<string, Reply>;
  /** postflop position, if known */
  heroIP: boolean | null;
  /** players still to act behind a first-in raise */
  behind: Seat6[];
}

export const POST_RANK: Record<string, number> = { SB: 0, BB: 1, UTG: 2, HJ: 3, CO: 4, BTN: 5 };
const NAME: Record<string, string> = { UTG: 'UTG', HJ: 'hijack', CO: 'cutoff', BTN: 'button', SB: 'small blind', BB: 'big blind' };
export const seatName = (s: string) => NAME[s] ?? s;
const the = (s: string) => (s === 'UTG' ? 'UTG' : `the ${seatName(s)}`);
const lc = (s: string) => s.toLowerCase();

const EVERY: Range = Object.fromEntries(ALL_CLASSES.map((h) => [h, 1]));

/** Range at the end of a line: the first chart's stored reach (if any) times each step's frequency. */
export function lineRange(steps: Step[]): Range {
  const first = steps.length ? chartById(steps[0].chart).reach : undefined;
  const out: Range = {};
  for (const hc of ALL_CLASSES) {
    let w = first ? first[hc] ?? 0 : 1;
    for (const s of steps) w *= strategyFor(chartById(s.chart), hc)[s.action] ?? 0;
    out[hc] = w;
  }
  return out;
}

/** The hands that reach a chart's decision. */
export const chartReach = (id: string): Range => chartById(id).reach ?? EVERY;
export const reachOf = (s: Situation): Range => (s.reach.length ? lineRange(s.reach) : chartReach(s.id));
export const replyReach = (r: Reply): Range => (r.reach.length ? lineRange(r.reach) : chartReach(r.chart));

/** The options the chart actually takes with some hand that gets here. */
export function usedActions(s: Situation): string[] {
  const reach = reachOf(s);
  const c = chartById(s.id);
  return s.actions.filter((a) => a === 'fold' || ALL_CLASSES.some((h) => (reach[h] ?? 0) > 0 && (c.actions[a]?.[h] ?? 0) > 0));
}

// ---------- 6-max, from the imported charts ----------
const GROUP_OF: Record<string, Group> = { rfi: 'open', 'vs-open': 'vs-open', 'vs-3bet': 'vs-3bet', 'vs-4bet': 'vs-4bet', 'vs-jam': 'vs-allin' };
/** The standard options at each kind of decision: every one is offered, and the chart says which are right. */
const OPTIONS: Record<Group, string[]> = {
  open: ['fold', 'limp', 'raise', 'allin'],
  'vs-open': ['fold', 'call', '3bet', 'allin'],
  'vs-3bet': ['fold', 'call', '4bet', 'allin'],
  'vs-4bet': ['fold', 'call', 'allin'],
  'vs-allin': ['fold', 'call'],
};
const VERB = ['opens to', '3-bets to', '4-bets to', '5-bets to'];
const MY_VERB = ['open to', '3-bet to', '4-bet to', '5-bet to'];

/** "You open to 2bb from UTG. The cutoff 3-bets to 6bb." */
function story(c: Chart): string {
  if (c.kind === 'rfi') return `It folds to you in ${the(c.hero)}.`;
  const acts = (c.line ?? '').split(', ').map((t) => {
    const [seat, ...rest] = t.split(' ');
    return { seat, what: rest.join(' ') };
  });
  const parts = acts.map((a, i) => {
    const me = a.seat === c.hero;
    const who = me ? 'you' : the(a.seat);
    const did = a.what === 'allin' ? (me ? 'shove all-in' : 'shoves all-in') : `${(me ? MY_VERB : VERB)[i]} ${a.what.replace('raise ', '')}`;
    return `${who} ${did}${me && i === 0 ? ` from ${the(c.hero)}` : ''}`;
  });
  const s = parts.join(', ');
  const tail = c.kind === 'vs-open' ? ` You are ${c.hero === 'BTN' ? 'on' : 'in'} ${the(c.hero)}.` : '';
  return `${s[0].toUpperCase()}${s.slice(1)}.${tail}`;
}

function label(c: Chart): string {
  const v = c.villain!;
  if (c.kind === 'vs-open') return `vs ${v} open`;
  if (c.kind === 'vs-3bet') return `vs ${v} 3-bet`;
  if (c.kind === 'vs-4bet') return `vs ${v} 4-bet`;
  return (c.line ?? '').split(', ').length === 3 ? `${v} shoves over your 3-bet` : `${v} shoves over your 4-bet`;
}

function fromChart(c: Chart): Situation {
  const group = GROUP_OF[c.kind];
  const actions = OPTIONS[group];
  const toCall = c.kind === 'rfi' ? 0 : c.toCall ?? 0;
  const hero = c.hero as Seat6;
  const limp = hero === 'SB' ? 0.5 : 1;
  const sizes: Record<string, string> = {
    limp: `Limp ${limp}bb`, call: `Call ${toCall}bb`, allin: 'All-in 100bb',
    ...Object.fromEntries(Object.entries(c.labels ?? {}).filter(([k]) => k !== 'fold')),
  };
  return {
    id: c.id, table: '6max', seat: hero, group, hero, villain: c.villain ?? null,
    label: c.kind === 'rfi' ? 'Open' : label(c), line: story(c),
    pot: c.pot ?? 1.5, toCall, potIfCall: (c.pot ?? 1.5) + toCall, invested: c.invested ?? 0,
    actions, sizes: Object.fromEntries(actions.filter((a) => a !== 'fold').map((a) => [a, sizes[a]])),
    reach: [], villainRange: c.villainFrom ? [c.villainFrom] : [],
    replies: Object.fromEntries(Object.entries(c.next ?? {}).map(([a, id]) => [a, { chart: id, reach: [] }])),
    heroIP: c.villain ? POST_RANK[hero] > POST_RANK[c.villain] : hero === 'BTN' ? true : hero === 'SB' ? false : null,
    behind: c.kind === 'rfi' ? SEATS6.slice(SEATS6.indexOf(hero) + 1) : [],
  };
}

const KIND_ORDER = ['rfi', 'vs-open', 'vs-3bet', 'vs-4bet', 'vs-jam'];
const SIX = CHARTS.filter((c) => !c.aggregate && !c.id.startsWith('hu-') && KIND_ORDER.includes(c.kind))
  .sort((a, b) => SEATS6.indexOf(a.hero as Seat6) - SEATS6.indexOf(b.hero as Seat6) || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || (a.line ?? '').split(', ').length - (b.line ?? '').split(', ').length || SEATS6.indexOf(a.villain as Seat6) - SEATS6.indexOf(b.villain as Seat6))
  .map(fromChart);

// ---------- heads-up, from the platform's heads-up solve ----------
// The button is the small blind. Sizes match scripts/preflop/solve-hu.ts: open 2.5bb
// or limp, iso-raise 4bb, 3-bet 10bb, 4-bet 22bb, then all-in; a shove is an option
// at every raise. Shoves the solve never makes (first in, over a limp, as a 3-bet)
// have no reply spot. Since the shove came in, the button jams over a 3-bet
// instead of 4-betting to 22bb (that 4-bet is only solver noise now), so the
// 4-bet and 5-bet spots are left out of the games; their charts stay for scoring.
const hu = (s: Omit<Situation, 'table' | 'behind'>): Situation => ({ ...s, table: 'hu', behind: [] });
const OPEN: Step = { chart: 'hu-sb-open', action: 'raise' };
const LIMP: Step = { chart: 'hu-sb-open', action: 'limp' };
const HU: Situation[] = [
  hu({ id: 'hu-sb-open', seat: 'HU-BTN', group: 'open', hero: 'button', villain: 'big blind', label: 'First in', line: 'Heads-up. You are on the button (small blind). You act first.', pot: 1.5, toCall: 0.5, potIfCall: 2, invested: 0.5, actions: ['fold', 'limp', 'raise', 'allin'], sizes: { limp: 'Limp 1bb', raise: 'Raise 2.5bb', allin: 'All-in 100bb' }, reach: [], villainRange: [], replies: { raise: { chart: 'hu-bb-vs-open', reach: [] } }, heroIP: true }),
  hu({ id: 'hu-bb-vs-limp', seat: 'HU-BB', group: 'vs-open', hero: 'big blind', villain: 'button', label: 'vs a limp', line: 'Heads-up. The button limps. You are in the big blind.', pot: 2, toCall: 0, potIfCall: 2, invested: 1, actions: ['check', 'raise', 'allin'], sizes: { raise: 'Raise 4bb', allin: 'All-in 100bb' }, reach: [], villainRange: [LIMP], replies: { raise: { chart: 'hu-sb-vs-iso', reach: [LIMP] } }, heroIP: false }),
  hu({ id: 'hu-bb-vs-open', seat: 'HU-BB', group: 'vs-open', hero: 'big blind', villain: 'button', label: 'vs a raise', line: 'Heads-up. The button raises to 2.5bb. You are in the big blind.', pot: 3.5, toCall: 1.5, potIfCall: 5, invested: 1, actions: ['fold', 'call', '3bet', 'allin'], sizes: { call: 'Call 1.5bb', '3bet': '3-bet 10bb', allin: 'All-in 100bb' }, reach: [], villainRange: [OPEN], replies: { '3bet': { chart: 'hu-sb-vs-3bet', reach: [OPEN] } }, heroIP: false }),
  hu({ id: 'hu-sb-vs-iso', seat: 'HU-BTN', group: 'vs-3bet', hero: 'button', villain: 'big blind', label: 'Limp, then a raise', line: 'Heads-up. You limp the button. The big blind raises to 4bb.', pot: 5, toCall: 3, potIfCall: 8, invested: 1, actions: ['fold', 'call', '3bet', 'allin'], sizes: { call: 'Call 3bb', '3bet': '3-bet 10bb', allin: 'All-in 100bb' }, reach: [LIMP], villainRange: [{ chart: 'hu-bb-vs-limp', action: 'raise' }], replies: { '3bet': { chart: 'hu-bb-vs-limp-3bet', reach: [{ chart: 'hu-bb-vs-limp', action: 'raise' }] } }, heroIP: true }),
  hu({ id: 'hu-sb-vs-3bet', seat: 'HU-BTN', group: 'vs-3bet', hero: 'button', villain: 'big blind', label: 'vs a 3-bet', line: 'Heads-up. You raise the button to 2.5bb. The big blind 3-bets to 10bb.', pot: 12.5, toCall: 7.5, potIfCall: 20, invested: 2.5, actions: ['fold', 'call', '4bet', 'allin'], sizes: { call: 'Call 7.5bb', '4bet': '4-bet 22bb', allin: 'All-in 100bb' }, reach: [OPEN], villainRange: [{ chart: 'hu-bb-vs-open', action: '3bet' }], replies: { '4bet': { chart: 'hu-bb-vs-4bet', reach: [{ chart: 'hu-bb-vs-open', action: '3bet' }] }, allin: { chart: 'hu-bb-vs-4bet-jam', reach: [{ chart: 'hu-bb-vs-open', action: '3bet' }] } }, heroIP: true }),
  hu({ id: 'hu-bb-vs-limp-3bet', seat: 'HU-BB', group: 'vs-3bet', hero: 'big blind', villain: 'button', label: 'vs a limp-3-bet', line: 'Heads-up. The button limps, you raise to 4bb, the button 3-bets to 10bb.', pot: 14, toCall: 6, potIfCall: 20, invested: 4, actions: ['fold', 'call', 'allin'], sizes: { call: 'Call 6bb', allin: 'All-in 100bb' }, reach: [{ chart: 'hu-bb-vs-limp', action: 'raise' }], villainRange: [LIMP, { chart: 'hu-sb-vs-iso', action: '3bet' }], replies: { allin: { chart: 'hu-sb-vs-limp-jam', reach: [LIMP, { chart: 'hu-sb-vs-iso', action: '3bet' }] } }, heroIP: false }),
  hu({ id: 'hu-bb-vs-4bet-jam', seat: 'HU-BB', group: 'vs-allin', hero: 'big blind', villain: 'button', label: 'Shove over your 3-bet', line: 'Heads-up. The button opens, you 3-bet to 10bb, the button shoves all-in for 100bb.', pot: 110, toCall: 90, potIfCall: 200, invested: 10, actions: ['fold', 'call'], sizes: { call: 'Call 90bb' }, reach: [{ chart: 'hu-bb-vs-open', action: '3bet' }], villainRange: [OPEN, { chart: 'hu-sb-vs-3bet', action: 'allin' }], replies: {}, heroIP: false }),
  hu({ id: 'hu-sb-vs-limp-jam', seat: 'HU-BTN', group: 'vs-allin', hero: 'button', villain: 'big blind', label: 'Shove after a limp-3-bet', line: 'Heads-up. You limp, the big blind raises to 4bb, you 3-bet to 10bb, the big blind shoves for 100bb.', pot: 110, toCall: 90, potIfCall: 200, invested: 10, actions: ['fold', 'call'], sizes: { call: 'Call 90bb' }, reach: [LIMP, { chart: 'hu-sb-vs-iso', action: '3bet' }], villainRange: [{ chart: 'hu-bb-vs-limp', action: 'raise' }, { chart: 'hu-bb-vs-limp-3bet', action: 'allin' }], replies: {}, heroIP: true }),
];

export const SITUATIONS: Situation[] = [...SIX, ...HU];
export const situationById = (id: string) => SITUATIONS.find((s) => s.id === id);
export const situationsFor = (seat: SeatKey) => SITUATIONS.filter((s) => s.seat === seat);

export const SEAT_LABEL: Record<SeatKey, string> = { UTG: 'UTG', HJ: 'HJ', CO: 'CO', BTN: 'BTN', SB: 'SB', BB: 'BB', 'HU-BTN': 'HU button', 'HU-BB': 'HU big blind' };
export const seatSlug = (k: SeatKey) => k.toLowerCase();
export const seatFromSlug = (s: string) => SEAT_KEYS.find((k) => seatSlug(k) === s);

/** Share of each action across the hands that reach a chart, combo-weighted. */
export function actionShares(chartId: string, reach: Range = chartReach(chartId)): Record<string, number> {
  const c = chartById(chartId);
  const out: Record<string, number> = {};
  let tot = 0;
  for (const hc of ALL_CLASSES) {
    const w = (reach[hc] ?? 0) * classCombos(hc);
    if (!w) continue;
    tot += w;
    for (const [a, f] of Object.entries(strategyFor(c, hc))) out[a] = (out[a] ?? 0) + w * f;
  }
  for (const a of Object.keys(out)) out[a] = tot ? out[a] / tot : 0;
  return out;
}

/** Share of all 1326 combos in a range. */
export function reachShare(r: Range): number {
  let n = 0;
  for (const hc of ALL_CLASSES) n += (r[hc] ?? 0) * classCombos(hc);
  return n / 1326;
}

/** Chance that every player behind folds to a first-in raise (card removal ignored). */
export function foldThrough(s: Situation): number {
  if (s.table === 'hu') return actionShares('hu-bb-vs-open', EVERY).fold ?? 0;
  let p = 1;
  for (const b of s.behind) p *= actionShares(`${lc(b)}-vs-${lc(s.hero)}`, EVERY).fold ?? 0;
  return p;
}
