---
stage: 5
games: [3bet-pot-flop]
prerequisites: [pot-odds-and-equity]
---
## The rule

**Stack-to-pot ratio (SPR) = effective stack ÷ pot on the flop. The lower the SPR, the more readily top pair stacks off.**

## Why

The **effective stack** is the smaller of the two stacks. Divide it by the pot at the start of the flop to get the SPR. It tells you how many pot-sized bets are left to play.

| SPR | Typical pot | What top pair does |
| --- | --- | --- |
| Under 3 | 4-bet pots, short stacks | Happy to get all in |
| 3 to 6 | 3-bet pots at 100bb | Usually commits with a good kicker; careful on wet boards |
| 6 to 12 | Single-raised pots at 100bb | Plays for one or two streets of value, not for stacks |
| Over 12 | Limped pots, deep stacks | Rarely wants to stack off |

The reason is simple: to get stacks in over three streets you need bets that grow the pot. At low SPR, two bets put everything in, and one pair is often good against the hands that will call. At high SPR, getting all the money in takes many raises, and the hands that let you do that have top pair beaten.

Decide your commitment plan on the flop: at low SPR with top pair, do not bet-fold.

## Worked example

You 3-bet to {{size btn-vs-co 3bet}} from the button and the cutoff calls. Pot: both 3-bets plus the blinds = **{{spot-pot btn-co-3bp}}**. Stacks: **{{spot-stack btn-co-3bp}}**.

SPR = {{spot-stack btn-co-3bp}} ÷ {{spot-pot btn-co-3bp}} ≈ **{{spr btn-co-3bp}}**.

You flop **A♦ K♠ on K♥ 7♣ 3♦** (top pair, top kicker). At SPR {{spr btn-co-3bp}}, two bets and a call get the stacks in, and you beat many hands that will continue. Plan to get it in.

In a single-raised pot ({{spot-pot btn-bb-srp}} pot, {{spot-stack btn-bb-srp}} stacks, SPR ≈ **{{spr btn-bb-srp}}**), the same hand plays for value but not necessarily for stacks if the big blind check-raises the turn and river.

## Play it

3-bet pot flop puts you in the low-SPR pot: bet sizes there are set with stacks in mind.
