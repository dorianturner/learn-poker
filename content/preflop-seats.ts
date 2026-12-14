// What to remember for each seat, shown above its charts. Exact numbers come
// live from the solve on the page; these are the ideas behind them.
import type { SeatKey } from '@/lib/poker/situations';

export const SEAT_IDEAS: Record<SeatKey, { name: string; points: string[] }> = {
  UTG: {
    name: 'under the gun',
    points: [
      'Five players act after you, so open tight: pairs down to 55, most suited aces, suited broadways, and only ATo+ and KQo offsuit.',
      'Nobody has opened before you, so UTG never faces an open. Your only other spot is a 3-bet after you open.',
      'Facing a 3-bet your range is strong, so you keep more than half of it: call the hands that play well, 4-bet the top. Blind 3-bets are bigger (10bb, not 7.5bb), so you fold more of your opens to them.',
    ],
  },
  HJ: {
    name: 'hijack',
    points: [
      'Opens a little wider than UTG: all suited aces but A2s, K9s, Q9s, KJo, A9o and 44 join.',
      'Against a UTG open, 3-bet or fold: with four players behind, a flat call invites a squeeze and plays a capped range.',
      'Facing a 3-bet from the cutoff or button you are out of position: fold about a third of your opens, the bottom of the range, and keep the hands that flop well.',
    ],
  },
  CO: {
    name: 'cutoff',
    points: [
      'Opens about a quarter of hands: every suited ace, suited kings down to K6s, small pairs, and offsuit broadways like KJo and KTo.',
      'Against an earlier open, 3-bet or fold, with a linear range: pairs down to 77, strong aces and suited broadways. The later the opener, the wider you go.',
      'A button 3-bet is small (7.5bb), so you defend about two thirds of your opens even out of position. Blind 3-bets are bigger (10bb): you fold about half.',
    ],
  },
  BTN: {
    name: 'button',
    points: [
      'Opens over a third of hands: only the blinds are left, and they are out of position after the flop. Every ace, every suited king, most suited queens.',
      'Against an open, 3-bet more often the later the opener: their range is wider, so your 3-bets get more folds.',
      'Facing a blind 3-bet you are in position, so you call more often than you 4-bet; you still fold about half your wide opening range.',
    ],
  },
  SB: {
    name: 'small blind',
    points: [
      'First in, you only have to get past the big blind, so you raise a wide range (3bb). In this model the small blind never limps.',
      'Against an open you are out of position to both players, so you play few hands (13–20%), split between calls and 3-bets.',
      'Facing a big-blind 3-bet you fold about half of your wide opens; call the hands that play well and 4-bet the top.',
    ],
  },
  BB: {
    name: 'big blind',
    points: [
      'You already have 1bb in and close the action, so you defend the most hands of any seat: you only need about 27% equity to call a 2.5bb open.',
      'Defend wider the later the opener: against the button you play most hands, against UTG far fewer.',
      'You never open, so your other spot is a 4-bet after your 3-bet. Continue with the top; the 3-bet bluffs fold.',
    ],
  },
  'HU-BTN': {
    name: 'heads-up button',
    points: [
      'You are the small blind and act first preflop, but last after the flop: play nearly every hand.',
      'Raise the hands that like folds and value; limp hands that play well but do not want to face a 3-bet.',
      'Facing a 3-bet in position, call the hands that play well; 4-bet the top and a few blockers.',
    ],
  },
  'HU-BB': {
    name: 'heads-up big blind',
    points: [
      'Against a 2.5bb raise you call 1.5bb to win 5bb: defend wide, roughly three hands in four.',
      'Against a limp, raise your value hands and good blockers; check the rest and see a free flop.',
      'Facing a 4-bet, shove the best hands, call some that play well, fold the bluffs.',
    ],
  },
};

/** The training game for a seat. */
export const seatGameId = (s: SeatKey) => (s === 'HU-BTN' ? 'hu-btn' : s === 'HU-BB' ? 'hu-bb' : `seat-${s.toLowerCase()}`);
