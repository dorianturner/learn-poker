---
stage: 1
games: []
prerequisites: [rules-and-hand-rankings]
---
## The rule

**A pair can be dealt 6 ways, a suited hand 4 ways, an offsuit hand 12 ways.** Every card you can see, in your hand or on the table, cuts the ways your opponent can hold certain hands. A card that does that is a **blocker**.

## Why

A **combo** is one exact two-card hand, such as A♠ K♦. There are 1,326 possible two-card hands in a deck.

- **A pair**, such as two queens: pick 2 of the 4 queens. That is **6** ways.
- **A suited hand**, such as ace-king of the same suit (AKs): one per suit, **4** ways.
- **An offsuit hand**, such as ace-king of different suits (AKo): 4 aces × 4 kings = 16, minus the 4 suited ones = **12** ways.

So ace-king of any kind can be dealt 16 ways: almost three times as often as any one pair.

Once you can see some cards, count only what is left. For a pair, if *n* cards of that rank are unseen, there are *n* × (*n* − 1) ÷ 2 combos. For two different ranks with *a* and *b* unseen, there are *a* × *b*.

Blockers matter most when your opponent's possible hands are few. If you hold the A♠ and three spades are on the table, your opponent cannot have the best possible flush. If you hold a king on a king-high board, your opponent has fewer ways to hold a king, so a bluff is more likely to work.

## Worked example

The flop is **K♠ 8♦ 3♣** and you hold **K♥ Q♥**. How many ways can your opponent have three kings (a pair of kings in their hand)?

Two kings are already visible (one on the table, one in your hand), so 2 are left. Combos = 2 × 1 ÷ 2 = **1**.

How many ways can they have ace-king? 4 aces are left and 2 kings: 4 × 2 = **8**, down from 16.

And a pair of eights? Three eights are left: 3 × 2 ÷ 2 = **3**. So your king cuts down their kings a lot, but they still have 1 + 3 + 3 = 7 ways to hold three of a kind (kings, eights or threes).

## Play it

Practise this in Hand review: when a hand is close, count your opponent's combos before you look at the answer.
