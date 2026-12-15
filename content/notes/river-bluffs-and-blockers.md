---
stage: 4
games: [river-bluff-or-check]
prerequisites: [turn-barrels-and-card-classes, combos-and-blockers]
---
## The rule

**Bluff with hands that make your opponent's calling hands less likely, and don't make their folding hands less likely.** On the river there are no cards to come, so the only question is whether they fold.

## Why

On the river a weak hand cannot improve: if you check, it loses at showdown. Betting turns it into a bluff. The best bluffs:

1. **Remove calling hands.** If you hold a card your opponent needs to call, they have fewer ways to hold a calling hand. Holding the A♥ when three hearts are on the table means they cannot have the best possible flush.
2. **Leave their folding hands alone.** Their folding hands are usually draws that missed. If you hold the same draw, you hold cards they would need for it, so they have fewer missed draws to fold. That is why bluffing with a missed draw is often worse than bluffing with a different weak hand.
3. **Cannot win any other way.** A hand that might win if you both check (a small pair, ace-high) does not need to bluff.

How many bluffs? A bet the size of the pot gives your opponent 2 to 1, so they need to win one time in three. To make calling and folding equally good for them, a third of your bets should be bluffs. At **75% of the pot** it is 30%; at **150%**, 37.5%. Bigger bets can carry more bluffs.

## Worked example

The board is **K♠ 8♦ 3♥ 7♣ 2♠**. You raised on the button and bet the flop; the big blind called, then checked the turn and the river.

You hold **Q♦ J♦**: queen-high, which almost never wins at showdown. The big blind's calling hands on the river are eights, sevens and weak kings. Its folding hands are missed straight draws like **T-9**, **6-5**, **5-4** and **6-4**.

- **Q♦ J♦** removes none of its calls, but none of its folds either. A reasonable bluff.
- **T♣ 9♣** would be worse: it holds cards from T-9, a hand that would have folded.
- **A♠ 4♠**: ace-high sometimes wins at showdown against missed draws, so it can check.

## Play it

River bluff or check gives you weak hands on solved rivers: check, bet {{bet btn-bb-srp river_ip 0}} or bet {{bet btn-bb-srp river_ip 1}}.
