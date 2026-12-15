---
stage: 5
games: [3bet-pot-flop]
prerequisites: [pot-odds-and-equity]
---
## The rule

**Stack-to-pot ratio (SPR) = the stack left ÷ the pot on the flop. The lower it is, the more willing you should be to put all your money in with one good pair.**

## Why

The **effective stack** is the smaller of the two stacks: that is all either player can win. Divide it by the pot at the start of the flop to get the SPR. It tells you roughly how many pot-sized bets are left.

| SPR | Where you see it | What a top pair does |
| --- | --- | --- |
| Under 3 | Pots that were re-raised twice (4-bet), short stacks | Happy to get all-in |
| 3 to 6 | Re-raised pots (3-bet) at 100bb | Usually all-in with a good kicker; careful on boards with many draws |
| 6 to 12 | Pots raised once, at 100bb | Bets for one or two streets, not for the whole stack |
| Over 12 | Pots nobody raised, or very deep stacks | Rarely wants to put the whole stack in |

The reason: to get the stacks in over three streets, each bet has to grow the pot. When the SPR is low, two bets put everything in, and one pair is often good against the hands that call. When it is high, getting all the money in takes several raises, and the hands that will go that far usually beat one pair.

Make your plan on the flop. With a low SPR and top pair, don't bet and then fold to a raise: you are already committed.

## Worked example

You re-raise to {{size btn-vs-co 3bet}} from the button and the cutoff calls. The pot (both bets plus the blinds) is **{{spot-pot btn-co-3bp}}**, and each of you has **{{spot-stack btn-co-3bp}}** left.

SPR = {{spot-stack btn-co-3bp}} ÷ {{spot-pot btn-co-3bp}} ≈ **{{spr btn-co-3bp}}**.

You hold **A♦ K♠** and the flop is **K♥ 7♣ 3♦**: top pair with the best kicker. At SPR {{spr btn-co-3bp}}, a few bets get all the money in, and you beat most of the hands that keep calling. Plan to get it in.

In a pot raised only once (pot {{spot-pot btn-bb-srp}}, stacks {{spot-stack btn-bb-srp}}, SPR about **{{spr btn-bb-srp}}**), the same hand bets for value but need not go all the way if the big blind raises on the turn and river.

## Play it

3-bet pot flop puts you in a low-SPR pot, where the bet sizes are chosen with the stacks in mind.
