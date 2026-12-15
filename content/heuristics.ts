// Rules of thumb, one per kind of situation. Every answer in every game shows
// the card for its spot, right or wrong, so a session works like flashcards:
// the aim is to carry the rule to the table, not to memorise each chart.
//
// Sources: the charts and solves in this course, plus widely taught heuristics
// (range and nut advantage for c-bets, blockers for 3-bet bluffs, the 2-and-4
// rule, pot odds and minimum defence). Keep the claims qualitative or use
// {{...}} figures, so a change in the data cannot make a card wrong.
import type { FlopClass, TurnClass } from '@/lib/poker/texture';
import { fillFigures } from '@/lib/content/figures';

export interface Heuristic {
  /** what kind of situation this is, e.g. "Facing a 3-bet out of position" */
  title: string;
  /** the rule, one line */
  rule: string;
  /** why it works, one or two sentences */
  why: string;
}

const H = (title: string, rule: string, why: string): Heuristic => ({ title, rule, why });

// ---------- foundations ----------

const HAND_RANKING: Record<string, Heuristic> = {
  'high-card': H('High card against high card', 'Compare the best five cards in order: the first difference decides.', 'Both players use the board too, so a kicker only counts if it makes the top five. A2 and A3 split on a board of K Q J 9 8.'),
  pair: H('Pair against pair', 'Higher pair wins; with the same pair, the best three kickers decide.', 'A kicker lower than all five board cards plays no part. Check whether the board already gives both players the same five.'),
  'two-pair': H('Two pair', 'Compare the top pair, then the second pair, then one kicker.', 'On a paired board everybody has a pair already; a hole card pair above the board pair often wins outright.'),
  trips: H('Trips and sets', 'Set (pocket pair plus one on the board) and trips (one card plus a board pair) rank the same; the kicker decides trips.', 'Sets are disguised; trips on a paired board are easy to see coming, and kickers matter.'),
  straight: H('Straights', 'The higher top card wins; the ace plays low only in A-2-3-4-5.', 'Four to a straight on the board means one card makes it for anyone: check who has the higher end.'),
  flush: H('Flushes', 'The highest card of the suit wins, then the next one down.', 'With four of a suit on board, a single high card of the suit beats a low one, and the board flush can play for both.'),
  'full-house': H('Full houses and better', 'Compare the three-of-a-kind first, then the pair.', 'On a paired board, the bigger trips (and a bigger pocket pair) wins: 99 on 9-9-K beats K9.'),
  split: H('Split pots', 'If both best five-card hands are the board, or equal, the pot splits.', 'Look for the board playing: a straight or flush on board, or kickers below all five board cards.'),
};

const POT_ODDS = H(
  'Pot odds',
  'Equity needed = call ÷ (pot after you call). Learn the common ones: ⅓ pot 20%, ½ pot 25%, ⅔ pot 29%, ¾ pot 30%, pot 33%, 2× pot 40%.',
  'A bigger bet asks for more equity, but never more than 50%: even an all-in overbet only needs you to win a bit under half the time.',
);

const OUTS: Record<string, Heuristic> = {
  flush: H('Flush draws', '9 outs. Rule of 2 and 4: about 18% on the next card, 35% by the river.', 'Take away outs that also improve your opponent, such as a card that pairs the board when they have a set.'),
  straight: H('Straight draws', 'Open-ended: 8 outs. Gutshot: 4. Double gutshot: 8.', 'Outs to the low end of a straight can give someone a higher one; discount them on coordinated boards.'),
  combo: H('Combo draws', 'Add the outs, but count each card once: flush plus open-ended is 15, not 17.', 'With 15 outs you are often a favourite against one pair with two cards to come: these hands want to get money in.'),
  made: H('Improving a made hand', 'Count the cards that give you the best hand: two pair and trips outs, not every card that pairs you.', 'Pairing your kicker can still lose to a better two pair, so only clean outs count.'),
  overcards: H('Overcards', 'Two overcards: 6 outs, often fewer clean ones.', 'A pair of overcards can still lose to two pair or a set; on wet boards overcards alone are weak.'),
};

// ---------- preflop, 6-max ----------

const OPEN: Record<string, Heuristic> = {
  UTG: H('Opening under the gun', 'Tight and strong: middle and high pairs, suited aces, suited broadways and the best offsuit aces and kings.', 'Five players can wake up with a hand behind you, and you will often be out of position. Small pairs and weak offsuit broadways are the first to drop.' + ' The chart opens {{share rfi-utg raise}} to {{size rfi-utg raise}}.'),
  HJ: H('Opening from the hijack', 'UTG’s range plus a few more suited kings and connectors and the next offsuit aces.', 'One fewer player behind lets you add hands that need fold equity, not raw strength.' + ' The chart opens {{share rfi-hj raise}} to {{size rfi-hj raise}}.'),
  CO: H('Opening from the cutoff', 'Add small pairs, more suited hands and weaker offsuit aces.', 'Only the button and blinds are left, and you have position on the blinds after the flop.' + ' The chart opens {{share rfi-co raise}} to {{size rfi-co raise}}.'),
  BTN: H('Opening from the button', 'Open wide: any pair, any suited ace or king, most suited hands, offsuit broadways.', 'You are guaranteed position after the flop and only the blinds can call. Folds win 1.5bb outright.' + ' The chart opens {{share rfi-btn raise}} to {{size rfi-btn raise}}.'),
  SB: H('Small blind first in', 'Raise or fold a wide range, with a bigger raise than other seats.', 'Only the big blind is left, but you will be out of position, so a bigger raise makes them fold more and simplifies the flop.' + ' The chart opens {{share rfi-sb raise}} to {{size rfi-sb raise}}.'),
};

const DEFEND: Record<string, Heuristic> = {
  UTG: H('Big blind against an early open', 'Call pairs, suited hands and good offsuit broadways; 3-bet only premium hands and a few blockers.', 'An early range is strong, so weak offsuit hands lose even at a good price. The small 2bb open still lets you call a lot.' + ' The chart defends {{share bb-vs-utg defend}} and 3-bets {{share bb-vs-utg 3bet}}.'),
  HJ: H('Big blind against the hijack', 'Call suited hands and pairs freely; offsuit hands need a good kicker.', 'The price is good, but the opener still holds many strong hands.' + ' The chart defends {{share bb-vs-hj defend}} and 3-bets {{share bb-vs-hj 3bet}}.'),
  CO: H('Big blind against the cutoff', 'Fewer calls than against a small open, more 3-bets.', 'The cutoff opens bigger (worse price), but with a wider range, so you call less and 3-bet more of the hands you keep.' + ' The chart defends {{share bb-vs-co defend}} and 3-bets {{share bb-vs-co 3bet}}.'),
  BTN: H('Big blind against the button', 'Defend about half your hands: you close the action at a good price.', 'The button opens weak hands too. Call most suited hands and connected offsuit hands; 3-bet value plus suited blockers.' + ' The chart defends {{share bb-vs-btn defend}} and 3-bets {{share bb-vs-btn 3bet}}.'),
  SB: H('Big blind against the small blind', 'Defend the most of any spot and 3-bet the most often.', 'The small blind’s range is wide and they are out of position all hand, so you can play many hands aggressively.' + ' The chart defends {{share bb-vs-sb defend}} and 3-bets {{share bb-vs-sb 3bet}}.'),
};

const GROUP: Record<string, Heuristic> = {
  open: H('First in', 'Raise or fold: limping gives up the chance to win the blinds right away.', 'Ranges widen as fewer players are left behind. Suited, connected hands climb the list; weak offsuit kickers fall off it.'),
  'vs-open': H('Facing an open', 'Out of position (blinds): 3-bet or fold, except the big blind, which calls a lot. In position: call some, 3-bet the rest.', 'Calling out of position with players behind invites a squeeze and plays a capped range. Bluff 3-bets use suited aces and suited broadways, which block the opener’s best hands.'),
  'vs-3bet': H('Facing a 3-bet after opening', 'Keep the top of your opening range: call hands that play well (pairs, suited broadways), 4-bet the best plus a few blockers, fold the offsuit bottom.', 'You do not have to defend like the big blind: the price is worse. In position you call more than you 4-bet.'),
  'vs-4bet': H('Facing a 4-bet', 'Continue with the top: call or shove strong pairs and AK, fold most bluffs.', 'Stacks are now shallow compared to the pot, so hands that do well all-in (high pairs, AK, AQs) are what continue.'),
  'vs-allin': H('Facing an all-in', 'Call only with hands that have enough equity against the shoving range; the price is the only thing that matters now.', 'There are no more decisions after a call, so playability means nothing. Big pairs and AK call; suited connectors fold.'),
};

// position-sensitive versions, for situations where the hero is in or out of position
const GROUP_IP: Record<string, Heuristic> = {
  'vs-open': H('Facing an open, in position', 'Call some hands that play well, 3-bet value and suited blockers, fold the rest.', 'Position after the flop lets you realise more equity, so flatting works here, unlike from the blinds.'),
  'vs-3bet': H('Facing a 3-bet, in position', 'Call more than you 4-bet: pairs, suited broadways and suited aces call; 4-bet the top and a few blockers.', 'Position lets you play a big pot profitably with hands that flop well.'),
};
const GROUP_OOP: Record<string, Heuristic> = {
  'vs-open': H('Facing an open, out of position', '3-bet or fold. The exception is the big blind, which calls a lot because it closes the action at a good price.', 'Calling out of position with players behind invites a squeeze and plays a weak range after the flop.'),
  'vs-3bet': H('Facing a 3-bet, out of position', 'Continue with the top of your range, and 4-bet a bigger share of it than in position.', 'Out of position you realise less equity, so calls are for hands that play well (pairs, suited broadways); strong hands and blockers 4-bet.'),
};

// ---------- preflop, heads-up ----------

const HU: Record<string, Heuristic> = {
  'sb-open': H('Heads-up button, first in', 'Play almost every hand: raise the hands that like folds and value, limp hands that play well but hate a 3-bet, fold only the worst.', 'You have position for the whole hand, and every hand you fold gives up the 0.5bb you posted.'),
  'bb-vs-limp': H('Heads-up big blind against a limp', 'Raise value hands and good blockers; check everything else and see a free flop.', 'A limp is a capped range, so raising takes the initiative; checking costs nothing.'),
  'bb-vs-open': H('Heads-up big blind against a raise', 'Defend most hands: you need only {{price hu-bb-vs-open}} equity against a wide range.', 'Fold only the weakest offsuit hands. 3-bet value plus hands with blockers and playability.'),
  'sb-vs-iso': H('Heads-up button: limp, then raised', 'Continue with hands that limped for playability; fold the weakest limps.', 'You are in position with a good price, but the big blind’s raising range is strong.'),
  'sb-vs-3bet': H('Heads-up button facing a 3-bet', 'Call hands that play well in position; shove the top; a small 4-bet does no better than a shove at 100bb.', 'The big blind 3-bets a wide range heads-up, so folding too much is the main leak.'),
  'bb-vs-limp-3bet': H('Heads-up big blind facing a limp-raise', 'Continue with strong hands only: a limp-raise is a strong range.', 'The button limped strong hands to trap, so respect the re-raise.'),
  'sb-vs-limp-jam': H('Heads-up button: limp-raised, then shoved on', 'Call with hands that do well all-in.', 'Only equity against the shoving range matters now.'),
  'bb-vs-4bet-jam': H('Heads-up big blind facing a shove', 'Call with big pairs and big aces; fold the 3-bet bluffs.', 'Your bluffs did their job by forcing a decision; now only equity matters.'),
};
const HU_GROUP: Record<string, string> = { open: 'sb-open', 'vs-open': 'bb-vs-open', 'vs-3bet': 'sb-vs-3bet', 'vs-allin': 'bb-vs-4bet-jam', 'vs-4bet': 'bb-vs-4bet-jam' };

// ---------- postflop ----------

/** As the preflop raiser (betting first in position, or after a check). */
const ATTACK: Record<FlopClass, Heuristic> = {
  'a-high-dry': H('Ace-high dry flop, as the raiser', 'Bet most of your range, often big; check some weak hands to protect your checks.', 'You hold more aces and strong hands (range advantage) and few turn cards change who is ahead, so betting wins often. Checking some hands keeps the caller from attacking every check.'),
  'a-high-wet': H('Ace-high flop with draws, as the raiser', 'Check about half; bet value, protection and your best draws.', 'You keep the range advantage, but draws give the caller equity, so your bets need a reason: value, protection or a draw.'),
  'high-dry': H('King or queen-high dry flop, as the raiser', 'Bet small with most of your range.', 'The raiser has most of the high cards and overpairs; a small bet is enough because the caller has few strong hands.'),
  'high-wet': H('King or queen-high flop with draws', 'Bet less often; when you bet, bet bigger.', 'The caller has many draws and pairs. Big bets charge draws and protect top pair; weak hands check.'),
  middle: H('Middle flop (T–8 high)', 'Check about half the time; when you bet, bet big.', 'These cards hit the caller’s suited connectors and small pairs, so your range advantage shrinks. Bet overpairs, strong top pairs and good draws.'),
  low: H('Low flop (7-high and lower)', 'Check most hands; bet big with overpairs and draws.', 'Low connected boards hit the caller’s range. Your overpairs are strong but vulnerable, so they bet big.'),
  paired: H('Paired flop, as the raiser', 'Bet small, often.', 'Few hands connect with a paired board, so the caller has to give up a lot; a small bet does the work.'),
  monotone: H('Monotone flop, as the raiser', 'Check more, and bet small when you bet.', 'Three of a suit means anyone can already have a flush or a draw; nobody has a big edge, so pots stay small.'),
};
const THREE_BET_POT = H('Flop in a 3-bet pot, as the 3-bettor', 'Bet most dry flops; check about half on wet, middle and low boards.', 'Your 3-bet range is much stronger than a calling range (overpairs, AK, AQ), and the pot is already big compared to the stacks.');

/** Defending against a c-bet. */
const DEFENCE: Record<FlopClass, Heuristic> = {
  'a-high-dry': H('Facing a c-bet on an ace-high dry flop', 'Fold the most here; continue with pairs and good draws; raise rarely.', 'The bettor has most of the aces, so your weak hands are behind and rarely improve.'),
  'a-high-wet': H('Facing a c-bet on an ace-high flop with draws', 'Continue with pairs and draws; raise rarely.', 'Draws give you equity to call; the bettor still has the strongest hands.'),
  'high-dry': H('Facing a c-bet on a king or queen-high dry flop', 'Call with pairs and good backdoors; raise some two pairs and sets with a few bluffs.', 'The bettor bets a lot here, so you must defend enough, but the board does not change much.'),
  'high-wet': H('Facing a c-bet on a high flop with draws', 'Defend wide: call pairs and draws.', 'This board hits your calling range, so you can continue with many hands.'),
  middle: H('Facing a c-bet on a middle flop', 'Defend wide and raise often: your range has the two pairs, sets and straight draws.', 'Middle cards are where the big blind’s range is strongest.'),
  low: H('Facing a c-bet on a low flop', 'Raise the most here: you hold the low sets, two pairs and straights.', 'The raiser has overpairs but few of the nut hands on low boards.'),
  paired: H('Facing a c-bet on a paired flop', 'Fold weak hands, call pairs, and raise trips plus some bluffs.', 'Few hands improve, so pairs are strong; the raise gives you a way to win with hands that missed.'),
  monotone: H('Facing a c-bet on a monotone flop', 'Call with pairs and flush cards; raise very rarely.', 'Anyone can have the flush, so raising gains little. Holding a high card of the suit is worth a lot.'),
};
const DEFENCE_BIG = 'Against a big bet, fold more and raise less: a big bet is a stronger range and lays a worse price.';

const TURN: Record<TurnClass, Heuristic> = {
  overcard: H('Turn overcard', 'Keep betting: an overcard to the flop helps the raiser’s range more than the caller’s.', 'The raiser has more of the big cards. Bet with hands that improved or have equity, and as bluffs with hands that block the caller’s strong hands.'),
  'pairs-board': H('Turn pairs the board', 'Barrel less, and smaller.', 'The pair rarely changes who is ahead, so value hands keep betting and bluffs give up.'),
  'flush-completing': H('Turn completes a flush', 'Keep betting about as often, but with flushes and the high cards of the suit.', 'The caller holds many draws. Bet your flushes, and bluff with the ace or king of the suit, which block the best flushes.'),
  straightening: H('Turn completes straights', 'Keep betting about as often, but with straights, strong hands and blockers; give up bare air.', 'Connected cards are the caller’s part of the deck, so the hands that bet change even when the frequency does not.'),
  brick: H('Blank turn', 'Keep the pressure on: barrel value and the best draws, often bigger.', 'Nothing changed, so the range edge you had on the flop still holds, and draws need charging.'),
};

const RIVER = H('River bluffs', 'Bluff with missed draws that block the hands that would call; check hands that can win at showdown.', 'A pot-sized bet needs one bluff for every two value bets; bluff with hands that cannot win otherwise.');
const BLUFF_CATCH: Record<string, Heuristic> = {
  '75': H('Facing a river bet', 'You need about 30% to call ¾ pot. Call with hands that block the bettor’s value and unblock their bluffs.', 'If you hold the cards they would value-bet with, they bluff more often; holding their missed draw cards makes them bluff less.'),
  '150': H('Facing a big river overbet', 'You need 37.5% to call 1.5× pot: call less, with the best bluff-catchers.', 'Overbets are polarised: nuts or air. Blockers decide which marginal hands call.'),
};

const EXPLOIT: Record<string, Heuristic> = {
  'under-bluffs-river': H('Against a player who under-bluffs rivers', 'Fold more bluff-catchers to their river bets.', 'If they bluff too little, calls lose; only call with hands that beat some of their value.'),
  'over-calls-river': H('Against a calling station', 'Value bet thinner and bluff less.', 'They pay off with worse hands and do not fold bluffs.'),
  'over-folds-river': H('Against a player who over-folds', 'Bluff more on the river.', 'Each bluff works more often than it needs to, even with hands that would never bluff against a solver.'),
};

// ---------- lookup ----------

/** Facts a game can pass in addition to the spot id. */
export interface HeuristicCtx { heroIP?: boolean; group?: string; bigBet?: boolean; seat?: string; villain?: string; chart?: string }

/** The rule-of-thumb card for one decision, with its {{...}} figures filled from the charts. */
export function heuristicFor(spot: string, ctx: HeuristicCtx = {}): Heuristic | null {
  const h = rawHeuristic(spot, ctx);
  return h && { title: h.title, rule: fillFigures(h.rule), why: fillFigures(h.why) };
}

function rawHeuristic(spot: string, ctx: HeuristicCtx = {}): Heuristic | null {
  const [game, rest] = spot.split(':');
  const group = (g: string) => (ctx.heroIP === true ? GROUP_IP[g] : ctx.heroIP === false ? GROUP_OOP[g] : undefined) ?? GROUP[g];
  switch (game) {
    case 'hand-ranking-duel': return HAND_RANKING[rest] ?? null;
    case 'pot-odds-blitz': return POT_ODDS;
    case 'outs-counter': return OUTS[rest] ?? null;
    case 'open-or-fold': return OPEN[rest] ?? GROUP.open;
    case 'defend-or-fold': return DEFEND[rest] ?? null;
    case 'hu-preflop': return (ctx.chart && HU[ctx.chart.slice(3)]) || HU[rest] || null;
    case 'hu-btn': case 'hu-bb': return (ctx.chart && HU[ctx.chart.slice(3)]) || HU[HU_GROUP[ctx.group ?? rest]] || group(rest);
    case 'btn-vs-bb-flop': case 'hu-cbet': return ATTACK[rest as FlopClass] ?? null;
    case '3bet-pot-flop': return THREE_BET_POT;
    case 'bb-vs-cbet': case 'hu-defend': {
      const d = DEFENCE[rest as FlopClass];
      return d && ctx.bigBet ? { ...d, why: `${d.why} ${DEFENCE_BIG}` } : d ?? null;
    }
    case 'barrel-or-give-up': return TURN[rest as TurnClass] ?? null;
    case 'river-bluff-or-check': return RIVER;
    case 'bluff-catcher': return BLUFF_CATCH[rest] ?? BLUFF_CATCH['75'];
    case 'exploit-mode': return EXPLOIT[rest] ?? null;
    default:
      // seat games, the ladder and preflop-any: <game>:<group>. The big blind facing an open has its own cards.
      if (ctx.seat === 'BB' && ctx.group === 'vs-open' && ctx.villain && DEFEND[ctx.villain]) return DEFEND[ctx.villain];
      if (ctx.group === 'open' && ctx.seat && OPEN[ctx.seat]) return OPEN[ctx.seat];
      return group(ctx.group ?? rest) ?? null;
  }
}
