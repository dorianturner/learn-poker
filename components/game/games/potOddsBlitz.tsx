'use client';
import { pick, shuffle } from '@/lib/poker/cards';
import { POT_SIZES } from '@/content/spots';
import { ActionBar } from '../ActionBar';
import type { GameImpl } from '../types';

interface Q { pot: number; bet: number; size: number; options: number[]; answer: number; spot: string }

const pct = (x: number) => Math.round(x * 100);

const game: GameImpl<Q> = {
  keys: [{ key: '1–4', label: 'Pick an answer' }],
  make({ rand, spot }) {
    const size = spot ? +spot.split(':')[1] : pick(POT_SIZES, rand);
    const pot = pick([4, 5.5, 6, 8, 10, 12, 16, 18, 20, 24, 30, 36, 40, 50, 60], rand);
    const bet = Math.round(pot * size) / 100;
    const answer = pct(bet / (pot + 2 * bet));
    const wrongs = new Set<number>([pct(bet / (pot + bet)), pct(bet / pot) > 95 ? answer + 12 : pct(bet / pot), answer + 7, answer - 6, answer + 4, answer - 9].filter((x) => x !== answer && x > 0 && x < 100));
    const options = shuffle([answer, ...shuffle([...wrongs], rand).slice(0, 3)], rand);
    return { pot, bet, size, options, answer, spot: `pot-odds-blitz:${size}` };
  },
  judge(q, a) {
    return {
      spot: q.spot, hand: `${q.bet}bb into ${q.pot}bb`, action: `${a}%`, ok: a === q.answer, evLost: null,
      summary: `${q.bet} ÷ (${q.pot} + ${q.bet} + ${q.bet}) = ${q.answer}%`,
      why: `You call ${q.bet}bb to win the ${q.pot}bb pot plus their ${q.bet}bb bet, so the pot after your call is ${+(q.pot + 2 * q.bet).toFixed(2)}bb and your ${q.bet}bb is ${q.answer}% of it. You need to win at least that often for the call to break even.`,
    };
  },
  View({ q, submit, locked }) {
    return (
      <>
        <div className="stage center" style={{ minHeight: 0, padding: 0 }}>
          <p className="meta">Pot</p>
          <p className="big">{q.pot}bb</p>
          <p className="meta">Villain bets</p>
          <p className="big">{q.bet}bb <span className="meta">({q.size}% pot)</span></p>
          <p className="q">Equity needed to call?</p>
        </div>
        <ActionBar enabled={!locked} actions={q.options.map((o, i) => ({ label: `${o}%`, key: String(i + 1), onPress: () => submit(o) }))} />
      </>
    );
  },
};
export default game;
