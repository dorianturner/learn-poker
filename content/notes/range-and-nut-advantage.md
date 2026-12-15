---
stage: 3
games: [btn-vs-bb-flop]
prerequisites: [combos-and-blockers, big-blind-defence]
---
## The rule

**If your hands are stronger overall, bet small and often. If you hold more of the very best hands, bet big.** Before looking at your own cards, ask two questions: whose hands does this flop help more, and who has more of the best possible hands?

## Why

After the flop your opponent does not know your cards. They only know your **range**: all the hands you could have, given how you have played. Good decisions start from the two ranges, not from your one hand.

- **Range advantage** means your hands are stronger on average. When the button's range wins 55% against the big blind's 45%, the button can bet with most of its hands: even its weak ones are often ahead or can improve, and the big blind cannot raise often enough to punish it.
- **Nut advantage** means you hold more of the very best hands (three of a kind, two pair, the best pairs). That lets you bet big: your opponent cannot call a big bet very often, because they have too few hands that beat yours.

The two often go together, but not always. On **K♠ 8♦ 3♣** the player who raised before the flop has more kings, especially ace-king and king-queen, and the pairs higher than a king's kicker: both advantages. On **7♥ 6♥ 5♣** the big blind holds more two pairs, three of a kinds and straights (it calls with hands like 9-8, 8-6 and 6-4 suited), so it has the nut advantage, even though the raiser's high pairs keep the overall strength close.

How the bet size follows:

| Situation | Usual flop bet |
| --- | --- |
| Stronger overall, but neither side has more of the best hands | Small (a quarter to a third of the pot), very often |
| Stronger overall and more of the best hands | Both sizes, often |
| The caller has more of the best hands | Check a lot; bet less often |

## Worked example

The button raises and the big blind calls. The flop is **A♠ 7♦ 2♣**.

- **Stronger overall:** the button. It has every ace-king, ace-queen, ace-jack and ace-ten, while the big blind would have re-raised most of its best aces before the flop.
- **More of the best hands:** also the button. Three sevens and three twos are split fairly evenly, but the button has far more aces with a good kicker.

Both advantages, so the button bets often and uses both sizes. In the solve it checks {{mix btn-bb-srp x a-high-dry 0}}, bets small {{mix btn-bb-srp x a-high-dry 1}} and bets big {{mix btn-bb-srp x a-high-dry 2}}. The big bet makes the big blind's weaker aces pay; the small bet takes the pot from hands that missed.

## Play it

C-bet or check deals solved flops as the raiser. Before you answer, decide who has each advantage.
