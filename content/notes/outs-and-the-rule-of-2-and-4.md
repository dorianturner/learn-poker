---
stage: 1
games: [outs-counter]
prerequisites: [pot-odds-and-equity]
---
## The rule

Count your **outs**, the cards that give you the best hand. **Outs × 2** is roughly your equity per card to come; **outs × 4** from the flop to the river when you will see both cards.

## Why

There are 52 cards. On the flop you can see 5 (two in your hand, three on the board), so 47 are unseen. Each out has a 1 in 47 chance of being the turn, about **2.1%**. On the turn, 46 are unseen, so each out is about **2.2%**. Doubling outs is a fast and close estimate.

From the flop to the river you get two cards, so your chance of hitting roughly doubles again, to about 4% per out. This only applies when you are sure to see both cards, for example when you or your opponent is all-in. Facing a bet on the flop with more betting to come on the turn, use × 2.

| Draw | Outs | Turn or river (× 2) | Flop to river (× 4) | Exact flop to river |
| --- | --- | --- | --- | --- |
| Gutshot straight | 4 | 8% | 16% | 16.5% |
| Two overcards | 6 | 12% | 24% | 24.1% |
| Open-ended straight | 8 | 16% | 32% | 31.5% |
| Flush draw | 9 | 18% | 36% | 35.0% |
| Flush + open-ended | 15 | 30% | 60% | 54.1% |

Above about 9 outs the × 4 rule overestimates; subtract a little for big draws.

**Clean outs** are outs that really give you the best hand. A flush card that also pairs the board can give your opponent a full house; a straight card that puts four to a flush on board can lose to a flush. Count only the outs that win.

## Worked example

You hold **J♥ T♥** on **Q♥ 9♠ 4♥**, and your opponent has **A♠ Q♣** (top pair).

- Flush draw: 13 hearts minus the 4 you can see = **9**.
- Open-ended straight draw: any king or eight. That is 8 cards, but K♥ and 8♥ are already counted as flush outs, so **6** more.
- Total: **15 clean outs** (a jack or ten would give you a pair, not enough to beat top pair).

On the flop, about 15 × 2 = 30% to hit on the turn, and about 54% to hit by the river if you are all-in. You are a slight favourite against top pair.

## Play it

Outs counter shows your hand, the villain's hand and a flop. Type how many cards give you the best hand on the next card.
