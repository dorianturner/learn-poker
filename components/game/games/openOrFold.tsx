'use client';
import { pick } from '@/lib/poker/cards';
import { chartById, strategyFor } from '@/lib/poker/preflop';
import { RFI_SEATS } from '@/content/spots';
import { sampleClass, dealClass, edgeClasses } from '@/lib/poker/sample';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { HoleCards, freqRows, isAcceptable, stratText } from './preflopCommon';
import { situationById } from '@/lib/poker/situations';
import { familyLine } from '@/lib/explain/preflop';
import type { GameImpl } from '../types';
import type { Card } from '@/lib/poker/cards';

interface Q { seat: string; hc: string; cards: Card[]; spot: string }

const chartFor = (seat: string) => chartById(`rfi-${seat.toLowerCase()}`);

const game: GameImpl<Q> = {
  keys: [{ key: 'R', label: 'Raise' }, { key: 'F', label: 'Fold' }],
  make({ rand, spot }) {
    const seat = spot?.split(':')[1] ?? pick(RFI_SEATS, rand);
    const chart = chartFor(seat);
    const f = (hc: string) => strategyFor(chart, hc).raise;
    const edge = edgeClasses(f);
    const hc = rand() < 0.6 ? sampleClass((h) => (edge.has(h) ? 1 : 0), rand) : sampleClass(() => 1, rand);
    return { seat, hc, cards: dealClass(hc, rand), spot: `open-or-fold:${seat}` };
  },
  judge(q, a) {
    const chart = chartFor(q.seat);
    const action = a as string;
    return {
      spot: q.spot, hand: `${q.seat} ${q.hc} (${cardsText(q.cards)})`, action, ok: isAcceptable(chart, q.hc, action), evLost: null,
      summary: `${q.hc} from ${q.seat}: ${stratText(chart, q.hc)}`,
      rows: freqRows(chart, q.hc, ['fold', 'raise'], action),
      why: familyLine(situationById(chart.id)!, q.hc),
    };
  },
  View({ q, submit, locked }) {
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>Folded to you in the {q.seat} ({(chartFor(q.seat).labels?.raise ?? 'Raise').toLowerCase()})</p>
        <HoleCards cards={q.cards} seat={q.seat} />
        <ActionBar
          enabled={!locked}
          actions={[
            { label: 'Fold', key: 'F', alt: ['1'], onPress: () => submit('fold') },
            { label: 'Raise', key: 'R', alt: ['2'], onPress: () => submit('raise'), primary: true },
          ]}
        />
      </>
    );
  },
};
export default game;
