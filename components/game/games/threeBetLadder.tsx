'use client';
import { pick, type Card } from '@/lib/poker/cards';
import { chartById, strategyFor, type Chart } from '@/lib/poker/preflop';
import { sampleClass, dealClass } from '@/lib/poker/sample';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { HoleCards, freqRows, stratText, PREFLOP_NOTE, ACTION_LABEL } from './preflopCommon';
import type { GameImpl } from '../types';

type Kind = 'vs-open' | 'vs-3bet' | 'vs-4bet';
interface Q { kind: Kind; chartId: string; hero: string; villain: string; hc: string; cards: Card[]; line: string; pot: number; actions: string[]; spot: string }

const VS_OPEN = ['hj-vs-utg', 'co-vs-utg', 'co-vs-hj', 'btn-vs-utg', 'btn-vs-hj', 'btn-vs-co', 'sb-vs-utg', 'sb-vs-hj', 'sb-vs-co', 'sb-vs-btn', 'bb-vs-co', 'bb-vs-btn'];
const VS_3BET: [string, string, string][] = [
  ['utg-vs-3bet', 'UTG', 'BTN'], ['hj-vs-3bet', 'HJ', 'CO'], ['co-vs-3bet', 'CO', 'BTN'], ['btn-vs-3bet', 'BTN', 'BB'], ['sb-vs-3bet', 'SB', 'BB'],
];
const IP_ORDER = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

function threeBetSize(hero: string, villain: string) {
  // in position about 3x the open, out of position about 4x
  const heroIp = IP_ORDER.indexOf(hero) > IP_ORDER.indexOf(villain) && hero !== 'SB' && hero !== 'BB';
  return heroIp ? 7.5 : villain === 'SB' ? 10 : 11;
}

/** EV scale: preflop spots are not solved here, so losses are estimated from chart frequency × a share of the pot. */
const scaleFor = (pot: number) => pot * 0.25;

function make({ rand, spot }: { rand: () => number; spot?: string }): Q {
  const kind = (spot?.split(':')[1] as Kind) ?? pick<Kind>(['vs-open', 'vs-open', 'vs-open', 'vs-3bet', 'vs-3bet', 'vs-4bet'], rand);
  if (kind === 'vs-open') {
    const id = pick(VS_OPEN, rand);
    const c = chartById(id);
    const [hero, villain] = [c.hero, c.villain!];
    const opener = chartById(`rfi-${villain.toLowerCase()}`);
    void opener;
    const f = (hc: string) => {
      const s = strategyFor(c, hc);
      return 0.15 + (1 - s.fold); // weighted toward hands that continue, with some folds
    };
    const hc = sampleClass(f, rand);
    const open = villain === 'SB' ? 3 : 2.5;
    const dead = (hero === 'SB' ? 0 : 0.5) + (hero === 'BB' ? 0 : 1);
    const pot = open + dead + (hero === 'SB' ? 0.5 : hero === 'BB' ? 1 : 0);
    return { kind, chartId: id, hero, villain, hc, cards: dealClass(hc, rand), line: `${villain} opens to ${open}bb. Action is on you in the ${hero}.`, pot, actions: ['fold', 'call', '3bet'], spot: '3bet-ladder:vs-open' };
  }
  if (kind === 'vs-3bet') {
    const [id, hero, villain] = pick(VS_3BET, rand);
    const rfi = chartById(`rfi-${hero.toLowerCase()}`);
    const hc = sampleClass((h) => strategyFor(rfi, h).raise, rand);
    const open = hero === 'SB' ? 3 : 2.5;
    const tb = villain === 'BB' || villain === 'SB' ? (hero === 'SB' ? 9 : 11) : 7.5;
    const pot = open + tb + (hero === 'SB' ? 0 : villain === 'BB' ? 0.5 : 1.5);
    return { kind, chartId: id, hero, villain, hc, cards: dealClass(hc, rand), line: `You open to ${open}bb from the ${hero}. ${villain} 3-bets to ${tb}bb.`, pot, actions: ['fold', 'call', '4bet'], spot: '3bet-ladder:vs-3bet' };
  }
  const [heroSeat, villain, src] = pick<[string, string, string]>([['BTN', 'CO', 'btn-vs-co'], ['SB', 'BTN', 'sb-vs-btn'], ['BB', 'BTN', 'bb-vs-btn'], ['CO', 'HJ', 'co-vs-hj']], rand);
  const src3 = chartById(src);
  const hc = sampleClass((h) => strategyFor(src3, h)['3bet'], rand);
  const tb = threeBetSize(heroSeat, villain);
  const fb = Math.round(tb * 2.2 * 2) / 2;
  const pot = tb + fb + 1.5 - (heroSeat === 'SB' ? 0.5 : heroSeat === 'BB' ? 1 : 0);
  return { kind: 'vs-4bet', chartId: 'vs-4bet', hero: heroSeat, villain, hc, cards: dealClass(hc, rand), line: `${villain} opens, you 3-bet to ${tb}bb from the ${heroSeat}. ${villain} 4-bets to ${fb}bb.`, pot, actions: ['fold', 'call', '5bet'], spot: '3bet-ladder:vs-4bet' };
}

const game: GameImpl<Q> = {
  keys: [{ key: '1 / F', label: 'Fold' }, { key: '2', label: 'Call' }, { key: '3 / R', label: 'Raise' }],
  make,
  judge(q, a) {
    const chart: Chart = chartById(q.chartId);
    const action = a as string;
    const s = strategyFor(chart, q.hc);
    const max = Math.max(...q.actions.map((x) => s[x] ?? 0));
    const evLost = Math.max(0, (max - (s[action] ?? 0)) * scaleFor(q.pot));
    const best = q.actions.reduce((b, x) => ((s[x] ?? 0) > (s[b] ?? 0) ? x : b), q.actions[0]);
    return {
      spot: q.spot, hand: `${q.hero} ${q.hc} (${cardsText(q.cards)})`, action: ACTION_LABEL[action] ?? action, ok: null, evLost,
      summary: evLost < 0.05 ? `Good: ${ACTION_LABEL[action]}` : `Best: ${ACTION_LABEL[best]}`,
      rows: freqRows(chart, q.hc, q.actions, action, scaleFor(q.pot)),
      why: `${chart.title}: ${q.hc} plays ${stratText(chart, q.hc)}. ${q.kind === 'vs-open' ? 'Continue with hands that do well against the opener’s range; 3-bet the top and suited blockers.' : q.kind === 'vs-3bet' ? 'Against a 3-bet, fold most of the opening range; call the hands that play well and 4-bet the very top plus a few blockers.' : 'Facing a 4-bet only the very top continues; most 3-bet bluffs fold.'}`,
      footnote: `EV loss is estimated: preflop is not solved here, so the loss is the chart frequency gap × ${Math.round(25)}% of the ${q.pot}bb pot. ${PREFLOP_NOTE}`,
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
