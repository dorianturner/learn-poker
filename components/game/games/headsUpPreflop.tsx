'use client';
// Every heads-up preflop decision, from both seats. The button is the small blind.
// Same engine and explanations as the seat games; spot ids kept as hu-preflop:<spot>.
import { SITUATIONS } from '@/lib/poker/situations';
import type { Card } from '@/lib/poker/cards';
import { makeSeatGame } from './seatPreflop';

// more of the common spots
const WEIGHTS: Record<string, number> = { 'hu-sb-open': 4, 'hu-bb-vs-limp': 2, 'hu-bb-vs-open': 4, 'hu-sb-vs-iso': 2, 'hu-sb-vs-3bet': 2, 'hu-bb-vs-limp-3bet': 1, 'hu-bb-vs-4bet': 1, 'hu-sb-vs-5bet': 1, 'hu-sb-vs-limp-jam': 1, 'hu-bb-vs-4bet-jam': 2, 'hu-bb-vs-iso-jam': 1 };

const base = makeSeatGame({
  situations: SITUATIONS.filter((s) => s.table === 'hu'),
  spotOf: (s) => `hu-preflop:${s.id.slice(3)}`,
  filter: (spot, s) => spot === `hu-preflop:${s.id.slice(3)}`,
  weight: (s) => WEIGHTS[s.id] ?? 1,
  seatName: (s) => (s.seat === 'HU-BTN' ? 'Button' : 'Big blind'),
});

const game: typeof base = {
  ...base,
  // older saved mistakes used { id, hc, cards }
  restore: (d) => {
    const x = d as { id?: string; sid?: string; hc: string; cards: Card[] };
    return base.restore!({ sid: x.sid ?? x.id, hc: x.hc, cards: x.cards });
  },
};
export default game;
