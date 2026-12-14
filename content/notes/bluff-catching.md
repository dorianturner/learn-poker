---
stage: 4
games: [bluff-catcher]
prerequisites: [pot-odds-and-equity, river-bluffs-and-blockers]
---
## The rule

**Call when the price beats how often they bluff.** Facing a river bet of B into pot P, call if more than B ÷ (P + 2B) of their bets are bluffs. **Against low-stakes players, under-call big river bets and almost never call river raises.**

## Why

A **bluff-catcher** is a hand that beats every bluff and loses to every value bet: second pair on the river, for example. Its decision rests entirely on how often the bettor bluffs.

From pot odds: calling B to win P + B needs B ÷ (P + 2B) equity, and against a polarised range your equity *is* the share of bluffs.

| Bet | Bluffs needed for a call |
| --- | --- |
| 50% pot | 25% |
| 75% pot | 30% |
| 100% pot | 33% |
| 150% pot | 37.5% |

At equilibrium, the bettor bluffs exactly enough to make you indifferent, and you call enough (MDF) to make their bluffs break even. Then which bluff-catchers call depends on **blockers**: call with hands that block their value bets and do not block their bluffs.

Real low-stakes pools are not balanced. They **under-bluff rivers**, especially with big bets and raises. If a player bluffs 15% when the price needs 30%, every call loses money, whatever the hand. Fold more bluff-catchers against them, and keep calling against the rare player who bluffs too much.

## Worked example

The pot is **18bb** on the river and the button bets **13.5bb** (75%). You hold **K♥ 9♣** on **K♠ 8♦ 3♥ 7♣ 2♠**, a weak king.

- You need 13.5 ÷ (18 + 27) = **30%** bluffs.
- Against an equilibrium bettor, weak top pair is near the middle of your range and calls.
- Against a typical NL25 regular who rarely bluffs big rivers: you are behind most value bets (better kings, sets, two pair) and the bluffs fall short of 30%. **Fold.**

## Play it

Bluff-catcher shows solved river bets: call or fold. Exploit mode reruns similar spots against a named pool tendency.
