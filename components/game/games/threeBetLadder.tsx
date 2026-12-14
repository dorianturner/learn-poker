'use client';
import { isCleanEv } from '@/lib/scoring';
import { pick, type Card } from '@/lib/poker/cards';
import { chartById, strategyFor, type Chart } from '@/lib/poker/preflop';
import { sampleClass, dealClass } from '@/lib/poker/sample';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { HoleCards, stratText, PREFLOP_NOTE, ACTION_LABEL } from './preflopCommon';
import type { GameImpl } from '../types';

type Kind = 'vs-open' | 'vs-3bet' | 'vs-4bet';
interface Q { kind: Kind; chartId: string; hero: string; villain: string; hc: string; cards: Card[]; line: string; pot: number; actions: string[]; spot: string }

// Sizes match the preflop solve: open 2.5bb (SB 3bb); 3-bet 3x in position, 4x out of
// position; 4-bet 2.2x. Postflop order decides who is in position.
const SEATS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const POST_RANK: Record<string, number> = { SB: 0, BB: 1, UTG: 2, HJ: 3, CO: 4, BTN: 5 };
const openOf = (seat: string) => (seat === 'SB' ? 3 : 2.5);
const threeBetTo = (tb: string, opener: string) => (POST_RANK[tb] > POST_RANK[opener] ? 3 : 4) * openOf(opener);
const fourBetTo = (t3: number) => Math.round(2.2 * t3 * 2) / 2;
/** Blinds posted by seats other than the two players (dead money). */
const dead = (a: string, b: string) => (a !== 'SB' && b !== 'SB' ? 0.5 : 0) + (a !== 'BB' && b !== 'BB' ? 1 : 0);
const lc = (x: string) => x.toLowerCase();
const PAIRS: [string, string][] = SEATS.slice(0, 5).flatMap((k, i) => SEATS.slice(i + 1).map((m) => [k, m] as [string, string]));

// Exact EVs from the preflop solve (loaded with this game only)
type EvTable = { classes: string[]; ev: Record<string, Record<string, number[]>> };
let EV: EvTable | null = null;
const loadEv = async () => (EV ??= (await import('@/data/preflop/ev.json')).default as unknown as EvTable);
function evOf(chartId: string, hc: string, action: string) {
  const t = EV?.ev[chartId];
  const i = EV?.classes.indexOf(hc) ?? -1;
  return t && i >= 0 && t[action] ? t[action][i] : null;
}

async function make({ rand, spot }: { rand: () => number; spot?: string }): Promise<Q> {
  await loadEv();
  const kind = (spot?.split(':')[1] as Kind) ?? pick<Kind>(['vs-open', 'vs-open', 'vs-open', 'vs-3bet', 'vs-3bet', 'vs-4bet'], rand);
  if (kind === 'vs-open') {
    const [opener, hero] = pick(PAIRS, rand);
    const id = `${lc(hero)}-vs-${lc(opener)}`;
    const c = chartById(id);
    const hc = sampleClass((h) => 0.15 + (1 - strategyFor(c, h).fold), rand);
    const pot = openOf(opener) + dead(opener, hero) + (hero === 'SB' ? 0.5 : hero === 'BB' ? 1 : 0);
    return { kind, chartId: id, hero, villain: opener, hc, cards: dealClass(hc, rand), line: `${opener} opens to ${openOf(opener)}bb. Action is on you in the ${hero}.`, pot, actions: ['fold', 'call', '3bet'], spot: '3bet-ladder:vs-open' };
  }
  if (kind === 'vs-3bet') {
    const [hero, tbSeat] = pick(PAIRS, rand);
    const id = `${lc(hero)}-vs-${lc(tbSeat)}-3bet`;
    const hc = sampleClass((h) => strategyFor(chartById(`rfi-${lc(hero)}`), h).raise, rand);
    const t3 = threeBetTo(tbSeat, hero);
    const pot = openOf(hero) + t3 + dead(hero, tbSeat);
    return { kind, chartId: id, hero, villain: tbSeat, hc, cards: dealClass(hc, rand), line: `You open to ${openOf(hero)}bb from the ${hero}. The ${tbSeat} 3-bets to ${t3}bb.`, pot, actions: ['fold', 'call', '4bet'], spot: '3bet-ladder:vs-3bet' };
  }
  const [opener, hero] = pick(PAIRS, rand);
  const src = chartById(`${lc(hero)}-vs-${lc(opener)}`);
  const hc = sampleClass((h) => strategyFor(src, h)['3bet'] ?? 0, rand);
  const t3 = threeBetTo(hero, opener);
  const t4 = fourBetTo(t3);
  const pot = t3 + t4 + dead(hero, opener);
  return { kind: 'vs-4bet', chartId: `${lc(hero)}-vs-${lc(opener)}-4bet`, hero, villain: opener, hc, cards: dealClass(hc, rand), line: `The ${opener} opens, you 3-bet to ${t3}bb from the ${hero}. The ${opener} 4-bets to ${t4}bb.`, pot, actions: ['fold', 'call', '5bet'], spot: '3bet-ladder:vs-4bet' };
}

const game: GameImpl<Q> = {
  keys: [{ key: '1 / F', label: 'Fold' }, { key: '2', label: 'Call' }, { key: '3 / R', label: 'Raise' }],
  make,
  judge(q, a) {
    const chart: Chart = chartById(q.chartId);
    const action = a as string;
    const s = strategyFor(chart, q.hc);
    const ev = Object.fromEntries(q.actions.map((x) => [x, evOf(q.chartId, q.hc, x) ?? 0]));
    const bestEv = Math.max(...q.actions.map((x) => ev[x]));
    const evLost = Math.max(0, bestEv - ev[action]);
    const best = q.actions.reduce((b, x) => (ev[x] > ev[b] ? x : b), q.actions[0]);
    const rows = q.actions.map((x) => ({ label: ACTION_LABEL[x] ?? x, freq: s[x] ?? 0, evLoss: Math.max(0, bestEv - ev[x]), chosen: x === action }));
    return {
      spot: q.spot, hand: `${q.hero} ${q.hc} (${cardsText(q.cards)})`, action: ACTION_LABEL[action] ?? action, ok: null, evLost,
      summary: isCleanEv(evLost) ? `Good: ${ACTION_LABEL[action]}` : `Best: ${ACTION_LABEL[best]}`,
      rows,
      why: `${chart.title}: ${q.hc} plays ${stratText(chart, q.hc)}. ${q.kind === 'vs-open' ? 'Continue with hands that do well against the opener’s range; 3-bet the top and suited blockers.' : q.kind === 'vs-3bet' ? 'Against a 3-bet, fold most of the opening range; call the hands that play well and 4-bet the very top plus a few blockers.' : 'Facing a 4-bet only the very top continues; most 3-bet bluffs fold.'}`,
      footnote: `EV from the preflop solve: ${chart.title}, ${q.hc}. ${PREFLOP_NOTE}`,
    };
  },
  View({ q, submit, locked }) {
    const raiseLabel = q.actions[2] === '3bet' ? '3-bet' : q.actions[2] === '4bet' ? '4-bet' : 'All-in';
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>{q.line}</p>
        <p className="meta" style={{ textAlign: 'center', margin: 0 }}>Pot {q.pot}bb · 100bb stacks</p>
        <HoleCards cards={q.cards} seat={q.hero} />
        <ActionBar
          enabled={!locked}
          actions={[
            { label: 'Fold', key: '1', alt: ['F'], onPress: () => submit('fold') },
            { label: 'Call', key: '2', alt: ['C'], onPress: () => submit('call') },
            { label: raiseLabel, key: '3', alt: ['R'], onPress: () => submit(q.actions[2]), primary: true },
          ]}
        />
      </>
    );
  },
};
export default game;
