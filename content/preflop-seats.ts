// What to remember for each seat, shown above its charts. Exact numbers come
// live from the charts on the page (6-max: Leakproof; heads-up: our solve);
// these are the ideas behind them, checked against those charts.
import type { SeatKey } from '@/lib/poker/situations';

export const SEAT_IDEAS: Record<SeatKey, { name: string; points: string[] }> = {
  UTG: {
    name: 'under the gun',
    points: [
      'Five players act after you, so open tight and small (2bb), about 18% of hands: every suited ace, suited broadways, pairs down to 66 (55 to 22 only sometimes), and offsuit only ATo+, KTo+, QJo.',
      'Nobody has opened before you, so UTG never faces an open. Your other spots come after you open: a 3-bet, then a shove over your 4-bet.',
      'Facing a 3-bet, keep about half your opens. Call the hands that play well (pairs, suited broadways), 4-bet the top and some suited-ace blockers, and fold the offsuit bottom.',
    ],
  },
  HJ: {
    name: 'hijack',
    points: [
      'Opens 2bb with about 22% of hands: UTG’s range plus K7s–K6s, Q9s, QTo, A9o–A7o and more small pairs.',
      'Against a UTG open, 3-bet or fold (about 9%): with four players behind, a flat call invites a squeeze and plays a capped range.',
      'Facing a 3-bet from a later seat you are out of position: fold the bottom half of your opens and keep the hands that flop well.',
    ],
  },
  CO: {
    name: 'cutoff',
    points: [
      'Opens 2.5bb with about 28% of hands: every suited ace, suited kings to K5s, J9s and T9s, offsuit aces down to A5o, and most pairs.',
      'Against an earlier open, 3-bet or fold, linear: pairs to 77, ATs+, suited broadways, AJo+ and KQo. About 10% of hands.',
      'When you 3-bet and get 4-bet, call with the hands that play well and shove the top: you fold only 20–40% because your 3-bet range was strong.',
    ],
  },
  BTN: {
    name: 'button',
    points: [
      'Opens about 43% of hands: only the blinds are left, and they are out of position after the flop. Every ace, every suited king, most suited queens and jacks, connectors down to 87s.',
      'The button is the one non-blind seat that flat-calls opens (about 6%), because it has position and only the blinds left. It 3-bets 9–12%, wider the later the opener.',
      'Facing a blind 3-bet you are in position, so you call more than you 4-bet, and fold about two thirds of your wide opening range.',
    ],
  },
  SB: {
    name: 'small blind',
    points: [
      'First in, you only have to get past the big blind: raise to 3bb with about 44% of hands. In these charts the small blind never limps.',
      'Against an open you are out of position to both players, so you 3-bet or fold, never call: 8% against UTG, 16% against the button. The 3-bet is big (4.5x) because you will be out of position.',
      'Facing a 4-bet you rarely fold (20–30%): your 3-bet range is strong, so call or shove most of it.',
    ],
  },
  BB: {
    name: 'big blind',
    points: [
      'You already have 1bb in and close the action, so you defend the most hands of any seat: against a 2bb open you call 1bb to win 4bb and need only 25% equity.',
      'Mostly call, and 3-bet (5.5x) a few hands: 6% against UTG up to 21% against the small blind. Against the button you defend half your hands.',
      'After your 3-bet, facing a 4-bet: call or shove the top, fold the bluffs (about 40%).',
    ],
  },
  'HU-BTN': {
    name: 'heads-up button',
    points: [
      'You are the small blind and act first preflop, but last after the flop: play nearly every hand.',
      'Raise the hands that like folds and value; limp hands that play well but do not want to face a 3-bet.',
      'Facing a 3-bet in position, call the hands that play well and shove the top (AA–TT, AK, some strong kings and queens). At 100bb a small 4-bet does no better than the shove.',
    ],
  },
  'HU-BB': {
    name: 'heads-up big blind',
    points: [
      'Against a 2.5bb raise you call 1.5bb to win 5bb: defend wide, roughly three hands in four.',
      'Against a limp, raise your value hands and good blockers; check the rest and see a free flop.',
      'After your 3-bet the button often shoves: call only with hands that do well all-in (TT+, AK, AQs), and fold the rest.',
    ],
  },
};

/** The training game for a seat. */
export const seatGameId = (s: SeatKey) => (s === 'HU-BTN' ? 'hu-btn' : s === 'HU-BB' ? 'hu-bb' : `seat-${s.toLowerCase()}`);
