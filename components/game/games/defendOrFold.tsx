'use client';
import { pick, type Card } from '@/lib/poker/cards';
import { chartById, strategyFor } from '@/lib/poker/preflop';
import { sampleClass, dealClass, edgeClasses } from '@/lib/poker/sample';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { HoleCards, freqRows, isAcceptable, stratText } from './preflopCommon';
import { situationById } from '@/lib/poker/situations';
import { familyLine } from '@/lib/explain/preflop';
import type { GameImpl } from '../types';

interface Q { opener: string; hc: string; cards: Card[]; spot: string }
const OPENERS = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
const chartFor = (o: string) => chartById(`bb-vs-${o.toLowerCase()}`);

const game: GameImpl<Q> = {
  keys: [{ key: '1 / F', label: 'Fold' }, { key: '2', label: 'Call' }, { key: '3 / R', label: '3-bet' }],
  make({ rand, spot }) {
    const opener = spot?.split(':')[1] ?? pick(OPENERS, rand);
    const chart = chartFor(opener);
    const cont = (hc: string) => 1 - strategyFor(chart, hc).fold;
    const edge = edgeClasses(cont);
    const hc = rand() < 0.6 ? sampleClass((h) => (edge.has(h) ? 1 : 0), rand) : sampleClass(() => 1, rand);
    return { opener, hc, cards: dealClass(hc, rand), spot: `defend-or-fold:${opener}` };
  },
  judge(q, a) {
    const chart = chartFor(q.opener);
    const action = a as string;
    return {
      spot: q.spot, hand: `BB vs ${q.opener} ${q.hc} (${cardsText(q.cards)})`, action, ok: isAcceptable(chart, q.hc, action), evLost: null,
      summary: `${q.hc} vs ${q.opener}: ${stratText(chart, q.hc)}`,
      rows: freqRows(chart, q.hc, ['fold', 'call', '3bet'], action),
      why: familyLine(situationById(chart.id)!, q.hc),
    };
  },
  View({ q, submit, locked }) {
    const size = chartFor(q.opener).line?.split(' ').pop() ?? '2.5bb';
    const labels = chartFor(q.opener).labels ?? {};
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>{q.opener} opens to {size}{q.opener === 'SB' ? '' : ', the small blind folds'}. You are in the big blind.</p>
        <HoleCards cards={q.cards} seat="BB" />
        <ActionBar
          enabled={!locked}
          actions={[
            { label: 'Fold', key: '1', alt: ['F'], onPress: () => submit('fold') },
            { label: labels.call ?? 'Call', key: '2', alt: ['C'], onPress: () => submit('call') },
            { label: labels['3bet'] ?? '3-bet', key: '3', alt: ['R'], onPress: () => submit('3bet'), primary: true },
          ]}
        />
      </>
    );
  },
};
export default game;
