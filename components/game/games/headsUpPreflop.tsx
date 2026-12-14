'use client';
import { isCleanEv } from '@/lib/scoring';
import { pick, type Card } from '@/lib/poker/cards';
import { chartById, strategyFor, HU_META } from '@/lib/poker/preflop';
import { sampleClass, dealClass } from '@/lib/poker/sample';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { HoleCards, stratText } from './preflopCommon';
import type { GameImpl } from '../types';

// Every heads-up preflop decision, from both seats. The button is the small blind.
// Sizes match scripts/preflop/solve-hu.ts: open 2.5bb or limp, iso 4bb, 3-bet 10bb,
// 4-bet 22bb, then all-in (100bb).

interface Spot {
  id: string;
  seat: 'BTN' | 'BB';
  line: string;
  pot: number;
  /** actions in button order, from the solve */
  actions: string[];
  /** where the hero's hand comes from: the range that reached this decision */
  from?: [string, string];
  why: string;
}

export const HU_SPOTS: Spot[] = [
  { id: 'hu-sb-open', seat: 'BTN', line: 'Heads-up. You are on the button (small blind). You act first.', pot: 1.5, actions: ['fold', 'limp', 'raise'], why: 'On the button you play most hands: raise the strong and the hands that like folds, limp many hands that play well but do not want a 3-bet.' },
  { id: 'hu-bb-vs-limp', seat: 'BB', line: 'The button limps. You are in the big blind.', pot: 2, actions: ['check', 'raise'], why: 'A limp caps the button’s range. Raise your value hands and good blockers; check hands that play fine in a small pot.' },
  { id: 'hu-bb-vs-open', seat: 'BB', line: 'The button raises to 2.5bb. You are in the big blind.', pot: 3.5, actions: ['fold', 'call', '3bet'], why: 'You close the action and get a good price: defend wide. 3-bet the top and hands that block the button’s best.' },
  { id: 'hu-sb-vs-iso', seat: 'BTN', line: 'You limp the button. The big blind raises to 4bb.', pot: 5, actions: ['fold', 'call', '3bet'], from: ['hu-sb-open', 'limp'], why: 'You limped, so you already priced yourself in: call most of the limping range, 3-bet the strong limps you kept as traps.' },
  { id: 'hu-sb-vs-3bet', seat: 'BTN', line: 'You raise the button to 2.5bb. The big blind 3-bets to 10bb.', pot: 12.5, actions: ['fold', 'call', '4bet'], from: ['hu-sb-open', 'raise'], why: 'In position you can call 3-bets with hands that play well. 4-bet the very top and a few blockers; fold the weakest opens.' },
  { id: 'hu-bb-vs-limp-3bet', seat: 'BB', line: 'The button limps, you raise to 4bb, the button 3-bets to 10bb.', pot: 14, actions: ['fold', 'call', 'allin'], from: ['hu-bb-vs-limp', 'raise'], why: 'A limp-3-bet is strong but the pot is big: continue widely, shove your best hands.' },
  { id: 'hu-bb-vs-4bet', seat: 'BB', line: 'The button opens, you 3-bet to 10bb, the button 4-bets to 22bb.', pot: 32, actions: ['fold', 'call', '5bet'], from: ['hu-bb-vs-open', '3bet'], why: 'Facing a 4-bet, shove the best hands, call some that play well, fold the bluffs.' },
  { id: 'hu-sb-vs-5bet', seat: 'BTN', line: 'You 4-bet to 22bb and the big blind shoves all-in for 100bb.', pot: 122, actions: ['fold', 'call'], from: ['hu-sb-vs-3bet', '4bet'], why: 'You need about 40% equity. Call with hands that do that well against a shoving range.' },
  { id: 'hu-sb-vs-limp-jam', seat: 'BTN', line: 'You limp, the big blind raises to 4bb, you 3-bet to 10bb, the big blind shoves for 100bb.', pot: 110, actions: ['fold', 'call'], from: ['hu-sb-vs-iso', '3bet'], why: 'Call off with the hands that are ahead of a shoving range often enough for the price.' },
];
// more of the common spots
const WEIGHTS: Record<string, number> = { 'hu-sb-open': 4, 'hu-bb-vs-limp': 2, 'hu-bb-vs-open': 4, 'hu-sb-vs-iso': 2, 'hu-sb-vs-3bet': 2, 'hu-bb-vs-limp-3bet': 1, 'hu-bb-vs-4bet': 1, 'hu-sb-vs-5bet': 1, 'hu-sb-vs-limp-jam': 1 };

export const ACTION_TEXT: Record<string, string> = { fold: 'Fold', limp: 'Limp', check: 'Check', call: 'Call', raise: 'Raise', '3bet': '3-bet', '4bet': '4-bet', '5bet': 'All-in', allin: 'All-in' };
const SIZE: Record<string, string> = { 'hu-sb-open:raise': 'Raise 2.5bb', 'hu-bb-vs-limp:raise': 'Raise 4bb', 'hu-bb-vs-open:3bet': '3-bet 10bb', 'hu-sb-vs-iso:3bet': '3-bet 10bb', 'hu-sb-vs-3bet:4bet': '4-bet 22bb' };

type EvTable = { classes: string[]; ev: Record<string, Record<string, number[]>> };
let EV: EvTable | null = null;
const loadEv = async () => (EV ??= (await import('@/data/preflop/hu-ev.json')).default as unknown as EvTable);
const evOf = (chart: string, hc: string, a: string) => {
  const i = EV?.classes.indexOf(hc) ?? -1;
  return i >= 0 ? EV?.ev[chart]?.[a]?.[i] ?? 0 : 0;
};

interface Q { spot: Spot; hc: string; cards: Card[] }

const game: GameImpl<Q> = {
  keys: [{ key: '1', label: 'Fold / check' }, { key: '2', label: 'Call / limp' }, { key: '3', label: 'Raise' }],
  async make({ rand, spot }) {
    await loadEv();
    const want = spot?.split(':')[1];
    const pool = HU_SPOTS.filter((s) => !want || s.id === `hu-${want}`);
    const bag = pool.flatMap((s) => Array(WEIGHTS[s.id] ?? 1).fill(s) as Spot[]);
    const s = pick(bag.length ? bag : HU_SPOTS, rand);
    // hands that reached this decision; lean towards the ones where the choice matters
    const reach = (hc: string) => (s.from ? strategyFor(chartById(s.from[0]), hc)[s.from[1]] ?? 0 : 1);
    const close = (hc: string) => {
      const evs = s.actions.map((a) => evOf(s.id, hc, a));
      return Math.max(...evs) - Math.min(...evs) < 1.5 ? 1 : 0.3;
    };
    const hc = sampleClass((h) => reach(h) * close(h), rand);
    return { spot: s, hc, cards: dealClass(hc, rand) };
  },
  serialize: (q) => ({ id: q.spot.id, hc: q.hc, cards: q.cards }),
  async restore(d) {
    await loadEv();
    const x = d as { id: string; hc: string; cards: Card[] };
    const spot = HU_SPOTS.find((s) => s.id === x.id);
    return spot ? { spot, hc: x.hc, cards: x.cards } : null;
  },
  judge(q, a) {
    const action = a as string;
    const chart = chartById(q.spot.id);
    const s = strategyFor(chart, q.hc);
    const ev = Object.fromEntries(q.spot.actions.map((x) => [x, evOf(q.spot.id, q.hc, x)]));
    const bestEv = Math.max(...Object.values(ev));
    const best = q.spot.actions.reduce((b, x) => (ev[x] > ev[b] ? x : b), q.spot.actions[0]);
    const evLost = Math.max(0, bestEv - ev[action]);
    return {
      spot: `hu-preflop:${q.spot.id.slice(3)}`,
      hand: `HU ${q.spot.seat} ${q.hc} (${cardsText(q.cards)})`,
      action: ACTION_TEXT[action] ?? action,
      ok: null,
      evLost,
      summary: isCleanEv(evLost) ? `Good: ${ACTION_TEXT[action]}` : `Best: ${ACTION_TEXT[best]}`,
      rows: q.spot.actions.map((x) => ({ label: ACTION_TEXT[x] ?? x, freq: x === 'fold' ? s.fold : s[x] ?? 0, evLoss: Math.max(0, bestEv - ev[x]), chosen: x === action })),
      why: `${q.hc} here plays ${stratText(chart, q.hc)}. ${q.spot.why}`,
      footnote: `${HU_META.format} ${HU_META.source}`,
    };
  },
  View({ q, submit, locked }) {
    const keys = ['1', '2', '3'];
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>{q.spot.line}</p>
        <p className="meta" style={{ textAlign: 'center', margin: 0 }}>Pot {q.spot.pot}bb · 100bb stacks</p>
        <HoleCards cards={q.cards} seat={q.spot.seat === 'BTN' ? 'Button' : 'Big blind'} />
        <ActionBar
          enabled={!locked}
          actions={q.spot.actions.map((x, k) => ({
            label: SIZE[`${q.spot.id}:${x}`] ?? ACTION_TEXT[x],
            key: keys[k],
            alt: x === 'fold' ? ['F'] : x === 'call' || x === 'check' ? ['C'] : [],
            onPress: () => submit(x),
            primary: k === q.spot.actions.length - 1,
          }))}
        />
      </>
    );
  },
};
export default game;
