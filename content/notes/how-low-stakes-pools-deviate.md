---
stage: 6
games: [exploit-mode]
prerequisites: [bluff-catching, polarised-and-merged-sizing]
---
## The rule

**Low-stakes pools under-bluff rivers and over-call small bets. Value-bet thinner, and fold more to big bets and raises.**

## Why

Equilibrium strategy is a defence: it cannot be beaten, but it does not take the most from players who make predictable mistakes. At NL25, the pool (all the players you meet, taken together) makes a few mistakes so consistently that you should change your strategy against them by default:

| Pool tendency | Why it happens | Your adjustment |
| --- | --- | --- |
| Bluffs rivers too rarely, especially with big bets and raises | Bluffing feels risky; giving up is easy | Fold more bluff-catchers to big river bets; fold most one-pair hands to river raises |
| Calls small bets too often | "It's only a small bet" | Value-bet thinner and smaller-to-medium with medium hands; bluff less into small-bet calls |
| Folds too often to 3-bets preflop | Plays fit-or-fold | 3-bet more, especially in position |
| C-bets flop and gives up turn | One-and-done betting | Float flops in position; bet when checked to on the turn |
| Rarely check-raises as a bluff | Check-raises are usually value | Fold more marginal hands to check-raises |

These are pool averages. Individual players differ, and a regular who knows this pattern may do the opposite. Use HUD stats (next note) to tell them apart.

The equilibrium answer is still your baseline: you deviate from it on purpose, in the direction of the mistake, and by an amount that matches how big the mistake is.

## Worked example

River, pot **20bb**. A player you have no reads on bets **20bb** (pot) into you, and you hold a bluff-catcher.

- Equilibrium: you need 33% bluffs to call; a balanced player would have them, so you call with your better bluff-catchers.
- Low-stakes pool: a pot-sized river bet is bluffed perhaps half as often as equilibrium, around 15–20%. Each call loses about (0.67 × 20) − (0.17 × 40) ≈ 6.6bb on average. **Fold** all but the best bluff-catchers.

## Play it

Exploit mode replays solved river spots with the villain locked to a named tendency, for example "Bluffs rivers half as often as equilibrium". Your EV is computed against that locked strategy.
