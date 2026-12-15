---
stage: 4
games: [river-bluff-or-check]
prerequisites: [turn-barrels-and-card-classes, combos-and-blockers]
---
## The rule

**Bluff with hands that block your opponent's calls and unblock their folds.** On the river there is no more equity to realise, so the only question is which hands fold.

## Why

On the river your weak hands have no draw left: if checked, they lose at showdown. A bet turns them into bluffs. The best bluffs are the hands that:

1. **Block calls.** If you hold a card that appears in your opponent's calling hands, they have fewer combos that can call. Holding the A♥ on a board with three hearts means they cannot have the nut flush.
2. **Unblock folds.** If your cards do not appear in their folding range (their missed draws), they keep all those combos and fold more. Bluffing with a missed flush draw is often worse than bluffing with a different weak hand, because your opponent's missed draws (which fold) are reduced by your holding.
3. **Have no showdown value.** A hand that can sometimes win by checking (third pair, ace high) does not need to bluff.

How many bluffs? A bettor who bets **pot** gives the caller 2:1, so the caller needs 33%; to make them indifferent, one third of your bets should be bluffs. At **75% pot** it is 30%; at **150%** it is 37.5%. Bigger bets carry more bluffs.

## Worked example

Board **K♠ 8♦ 3♥ 7♣ 2♠**. You opened the button and bet the flop; the big blind called and checked twice since.

You hold **Q♦ J♦**: queen high with no showdown value. Your opponent's calling range on the river has 8x, 7x and weak kings; their folding range has missed straight draws like **T9**, **65**, **54**, **64**.

- QJ blocks none of their calls, but also none of their folds. A reasonable bluff.
- **T♣ 9♣** would be worse: it blocks T9, a hand that would fold.
- **A♠ 4♠**: ace high has some showdown value against missed draws, so it can check.

## Play it

River bluff or check gives you weak hands on solved rivers: check, bet {{bet btn-bb-srp river_ip 0}} or bet {{bet btn-bb-srp river_ip 1}}.
