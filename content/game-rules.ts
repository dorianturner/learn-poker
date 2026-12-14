// One-sentence rules shown on each game's intro screen. Kept apart from
// curriculum.ts so the app shell does not ship them.
export const GAME_RULES: Record<string, string> = {
  'hand-ranking-duel': 'Pick the hand that wins on this board, or Split if they tie.',
  'pot-odds-blitz': 'Pick the equity you need to call: call ÷ (pot + bet + call).',
  'outs-counter': 'Type how many cards give you the best hand against the villain shown, then press Enter.',
  'open-or-fold': 'It folds to you. Raise (R) if the hand is in your opening range, or fold (F).',
  'defend-or-fold': 'You are in the big blind facing an open. Fold (1), call (2) or 3-bet (3).',
  '3bet-ladder': 'Ten preflop decisions with sizes. Choose fold, call or raise at each step; graded by EV lost.',
  'btn-vs-bb-flop': 'You opened and the big blind called and checked. Check, bet 33% or bet 75%.',
  'bb-vs-cbet': 'You defended the big blind, checked, and the button bet. Fold, call or raise.',
  'barrel-or-give-up': 'Your flop c-bet was called. Check, bet 50% or bet 125% on the turn.',
  'river-bluff-or-check': 'Your draw missed or your hand is weak. Check, bet 75% or bet 150% on the river.',
  'bluff-catcher': 'The button bets the river. Call or fold.',
  '3bet-pot-flop': 'You 3-bet the cutoff from the button and they called and checked. Check, bet 25% or bet 50%.',
  'exploit-mode': 'The villain card names a tendency. Play the river against that player, not against a solver.',
  'hu-preflop': 'Heads-up, 100bb. You are the button (small blind) or the big blind. Pick the play; graded by EV lost.',
  'hu-cbet': 'Heads-up. You raised the button and the big blind called and checked. Check, bet 33% or bet 75%.',
  'hu-defend': 'Heads-up. You called the button’s raise in the big blind and checked; the button bets. Fold, call or raise.',
  'whats-the-play': 'A real hand, any street. Read the situation and pick the play. Graded by EV lost.',
  'mistake-bank': 'Replay your ten costliest saved mistakes.',
};
