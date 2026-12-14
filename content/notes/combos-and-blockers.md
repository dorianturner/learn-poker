---
stage: 1
games: [combo-counter]
prerequisites: [rules-and-hand-rankings]
---
## The rule

**Pairs have 6 combos, suited hands 4, offsuit hands 12.** Every card you can see, in your hand or on the board, removes combos from your opponent's range: that is a **blocker**.

## Why

A **combo** is one exact two-card holding, such as A♠K♦. There are 1,326 two-card combos in a deck.

- A pocket pair such as QQ: choose 2 of the 4 queens = **6** combos.
- A suited hand such as AKs: one per suit = **4** combos.
- An offsuit hand such as AKo: 4 aces × 4 kings, minus the 4 suited = **12** combos.

So AK as a whole is 16 combos, nearly three times as many as any one pair.

When cards are visible, count only the combos left. For a pair with *n* of the rank left in the deck, combos = *n* × (*n* − 1) ÷ 2. For two different ranks with *a* and *b* left, combos = *a* × *b*, minus any suited ones you are excluding or plus only the suited ones you want.

Blockers matter most when ranges are narrow. If you hold the A♠ on a board with three spades, your opponent cannot have the nut flush. If you hold a king on a K-high board, your opponent has fewer combos of top pair, so a bluff is more likely to get folds.

## Worked example

The flop is **K♠ 8♦ 3♣** and you hold **K♥ Q♥**. How many combos of **KK** (a set of kings) can your opponent have?

Two kings are visible (K♠ on the board, K♥ in your hand), so 2 are left. Combos = 2 × 1 ÷ 2 = **1**.

How many combos of **AK**? Aces: 4 left. Kings: 2 left. Combos = 4 × 2 = **8**, down from 16.

And **88**? Three eights left: 3 × 2 ÷ 2 = **3** combos. Your king blocks top pair heavily, but the sets are 1 + 3 + 3 = 7 combos of KK, 88 and 33.

## Play it

Combo counter names a hand class and shows the cards that are gone. Type how many combos are left.
