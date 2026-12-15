---
stage: 1
games: [outs-counter]
prerequisites: [pot-odds-and-equity]
---
## The rule

Count your **outs**: the cards that would give you the best hand. **Outs × 2** is roughly your chance of hitting on the next card. **Outs × 4** is roughly your chance from the flop to the river, if you are sure to see both cards.

## Why

There are 52 cards. On the flop you can see five (two in your hand, three on the table), so 47 are unseen. Each out has a 1 in 47 chance of coming next: about **2%**. Doubling your outs is a quick, close estimate.

From the flop to the river you see two more cards, so your chance roughly doubles again: about 4% per out. Only use × 4 when you will definitely see both cards, for example when someone is all-in. If you are facing a bet on the flop and could face another on the turn, use × 2.

| Draw | Outs | Next card (× 2) | Flop to river (× 4) | Exact flop to river |
| --- | --- | --- | --- | --- |
| Gutshot (inside) straight draw | 4 | 8% | 16% | 16.5% |
| Two cards higher than the board | 6 | 12% | 24% | 24.1% |
| Open-ended straight draw | 8 | 16% | 32% | 31.5% |
| Flush draw | 9 | 18% | 36% | 35.0% |
| Flush draw + open-ended | 15 | 30% | 60% | 54.1% |

With more than about 9 outs, × 4 is too generous: knock a few points off for big draws.

Only count **clean outs**: cards that really give you the best hand. A card that makes your flush but also pairs the board could give your opponent a full house. A card that makes your straight but puts four of a suit on the table could lose to a flush. Count only the cards that win.

## Worked example

You hold **J♥ T♥** on a flop of **Q♥ 9♠ 4♥**. Your opponent has **A♠ Q♣**: a pair of queens.

- **Flush:** there are 13 hearts and you can see 4, so **9** are left.
- **Straight:** any king or eight. That is 8 cards, but the K♥ and 8♥ are already counted as flush cards, so **6** more.
- **Total: 15 outs.** (A jack or ten would give you a pair, which still loses to their queens, so those do not count.)

On the flop you have about 15 × 2 = 30% to hit on the turn, and about 54% to hit by the river if you are all-in. You are a small favourite against a pair of queens.

## Play it

Outs counter shows your hand, your opponent's hand and a flop. Count the cards that give you the best hand on the next card.
