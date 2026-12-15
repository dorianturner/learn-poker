---
stage: 1
games: [pot-odds-blitz, outs-counter, hand-ranking-duel]
prerequisites: [pot-odds-and-equity, outs-and-the-rule-of-2-and-4]
---
## The rule

**Learn a handful of shortcuts so the maths is instant at the table: the price of a call, your outs, how many ways a hand can be dealt, and position.** Exact numbers matter less than knowing which side of the line you are on.

## The heuristics

1. **Price of a call: bet ÷ (pot + 2 × bet).** That is how often you must win for the call to break even. Learn the common sizes by heart: ⅓ pot needs 20%, ½ pot 25%, ⅔ pot 29%, ¾ pot 30%, pot 33%, 2× pot 40%.
2. **A bluff must work bet ÷ (pot + bet) of the time.** A ½-pot bluff needs a third of folds, a pot-sized bluff half. Small bluffs need far fewer folds, which is why small bets are cheap ways to take pots.
3. **Rule of 2 and 4.** Outs × 2 is your chance on the next card; outs × 4 is your chance by the river when you will see both cards. Above 8 outs, take away the extra (12 outs × 4 = 48, minus 4 = 44%; the true figure is 45%).
4. **Count only clean outs.** Take away cards that pair the board when your opponent can have a set, or that make you a flush when a higher flush is possible. A "9-out" flush draw on a paired board is closer to 7.
5. **A pair can be dealt 6 ways, a suited hand 4, an offsuit hand 12.** A card on the board or in your hand removes combos: on an ace-high board there are only 3 combos of AA left, and when you hold an ace there are 12 combos of AK, not 16.
6. **Position is worth more than cards.** Acting last lets you see what your opponent does first, control the size of the pot, and get more of your hands to showdown. Play more hands the closer you sit to the button.
7. **Implied odds need three things:** a draw to the best hand, an opponent with a strong hand who will pay, and stacks deep enough to win much more later. Missing any one, use the plain price.
8. **Hand strength is relative to the board.** Top pair on a four-flush board, or a straight on a paired board, can be a bluff-catcher. Ask "what beats me, and what pays me?"

## Worked example

The pot is 10bb on the turn and your opponent bets 5bb. You hold a flush draw: 9 outs.

- **Price:** 5 ÷ (10 + 10) = 25%.
- **Chance:** one card to come, 9 × 2 = 18%.
- 18% is short of 25%, so calling is a loss on the price alone. You need implied odds: when you hit, you must win about 8bb more on average. Against an opponent who will pay off a big river bet, that is reasonable; against a cautious one, fold.

## Where they break

The rule of 4 overstates draws that need both cards when you face a bet on the turn as well: you only see both cards if you call twice. Implied odds are overestimated far more often than underestimated.

## Sources

Pot odds, the rule of 2 and 4 and combo counting are standard poker arithmetic. The implied-odds checklist follows common training-site advice.

## Play it

Pot odds asks for the price, Outs counter for clean outs, and Hand ranking duel for who wins at showdown.
