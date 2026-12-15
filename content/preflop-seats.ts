// What to remember for each seat, shown above its charts. Every number is a
// {{...}} figure (lib/content/figures.ts), filled from the charts (6-max:
// Leakproof; heads-up: our solve) when the page renders.
import type { SeatKey } from '@/lib/poker/situations';

export const SEAT_IDEAS: Record<SeatKey, { name: string; points: string[] }> = {
  UTG: {
    name: 'under the gun',
    points: [
      'Five players act after you, so open tight and small ({{size rfi-utg raise}}), {{share rfi-utg raise}} of hands: {{range rfi-utg raise}}.',
      'Nobody has opened before you, so UTG never faces an open. Your other spots come after you open: a 3-bet, then a shove over your 4-bet.',
      'Facing a 3-bet from the cutoff you keep {{share utg-vs-co-3bet defend}} of your opens: call the hands that play well (pairs, suited broadways), 4-bet the top and some suited-ace blockers, and fold the offsuit bottom.',
    ],
  },
  HJ: {
    name: 'hijack',
    points: [
      'Opens {{size rfi-hj raise}} with {{share rfi-hj raise}} of hands: UTG’s range plus {{adds rfi-hj rfi-utg raise}}.',
      'Against a UTG open, 3-bet or fold ({{share hj-vs-utg 3bet}} 3-bets): with four players behind, a flat call invites a squeeze and plays a capped range.',
      'Facing a 3-bet from a later seat you are out of position: against the button you keep {{share hj-vs-btn-3bet defend}} of your opens, the hands that flop well.',
    ],
  },
  CO: {
    name: 'cutoff',
    points: [
      'Opens {{size rfi-co raise}} with {{share rfi-co raise}} of hands: the hijack’s range plus {{adds rfi-co rfi-hj raise}}.',
      'Against an earlier open, 3-bet or fold, with a linear range: against UTG that is {{range co-vs-utg 3bet}} ({{share co-vs-utg 3bet}}).',
      'When you 3-bet and get 4-bet, call the hands that play well and shove the top: against UTG’s 4-bet you fold only {{share co-vs-utg-4bet fold}}, because your 3-bet range was strong.',
    ],
  },
  BTN: {
    name: 'button',
    points: [
      'Opens {{share rfi-btn raise}} of hands to {{size rfi-btn raise}}: only the blinds are left, and they are out of position after the flop.',
      'The button is the one non-blind seat that flat-calls opens ({{share btn-vs-co call}} against the cutoff), because it has position and only the blinds left. It 3-bets {{share btn-vs-utg 3bet}} against UTG and {{share btn-vs-co 3bet}} against the cutoff: wider the later the opener.',
      'Facing a blind 3-bet you are in position, so you call more than you 4-bet: against the big blind you call {{share btn-vs-bb-3bet call}} and fold {{share btn-vs-bb-3bet fold}} of your wide opening range.',
    ],
  },
  SB: {
    name: 'small blind',
    points: [
      'First in, you only have to get past the big blind: raise to {{size rfi-sb raise}} with {{share rfi-sb raise}} of hands. In these charts the small blind never limps.',
      'Against an open you are out of position to both players, so you 3-bet or fold, never call: {{share sb-vs-utg 3bet}} against UTG, {{share sb-vs-btn 3bet}} against the button. The 3-bet is big ({{size sb-vs-btn 3bet}} against a {{size rfi-btn raise}} open) because you will be out of position.',
      'Facing a 4-bet you rarely fold (against the button: {{share sb-vs-btn-4bet fold}}): your 3-bet range is strong, so call or shove most of it.',
    ],
  },
  BB: {
    name: 'big blind',
    points: [
      'You already have 1bb in and close the action, so you defend the most hands of any seat: against a {{size rfi-btn raise}} button open you call {{tocall bb-vs-btn}} to make a {{potafter bb-vs-btn}} pot and need only {{price bb-vs-btn}} equity.',
      'Mostly call, and 3-bet a few hands: {{share bb-vs-utg 3bet}} against UTG up to {{share bb-vs-sb 3bet}} against the small blind. Against the button you defend {{share bb-vs-btn defend}} of your hands.',
      'After your 3-bet, facing a 4-bet: call or shove the top, fold the bluffs (against the button: {{share bb-vs-btn-4bet fold}} fold).',
    ],
  },
  'HU-BTN': {
    name: 'heads-up button',
    points: [
      'You are the small blind and act first preflop, but last after the flop: you play {{share hu-sb-open defend}} of hands.',
      'Raise ({{share hu-sb-open raise}}) the hands that like folds and value; limp ({{share hu-sb-open limp}}) hands that play well but do not want to face a 3-bet, and some strong hands to trap.',
      'Facing a 3-bet in position, call the hands that play well ({{share hu-sb-vs-3bet call}}) and shove the top ({{share hu-sb-vs-3bet allin}}): at 100bb a small 4-bet does no better than the shove.',
    ],
  },
  'HU-BB': {
    name: 'heads-up big blind',
    points: [
      'Against a {{size hu-sb-open raise}} raise you call {{tocall hu-bb-vs-open}} to make a {{potafter hu-bb-vs-open}} pot: defend wide, {{share hu-bb-vs-open defend}} of hands.',
      'Against a limp, raise your value hands and good blockers ({{share hu-bb-vs-limp raise}}); check the rest and see a free flop.',
      'After your 3-bet the button often shoves: call only with hands that do well all-in ({{range hu-bb-vs-4bet-jam call}}), and fold the rest.',
    ],
  },
};

/** The training game for a seat. */
export const seatGameId = (s: SeatKey) => (s === 'HU-BTN' ? 'hu-btn' : s === 'HU-BB' ? 'hu-bb' : `seat-${s.toLowerCase()}`);
