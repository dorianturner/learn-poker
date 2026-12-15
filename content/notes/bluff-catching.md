---
stage: 4
games: [bluff-catcher]
prerequisites: [pot-odds-and-equity, river-bluffs-and-blockers]
---
## The rule

**Call a river bet when your opponent bluffs more often than the price needs.** Facing a bet of B into a pot of P, call if more than B ÷ (P + 2B) of their bets are bluffs. **Against low-stakes players, call big river bets less often, and almost never call a river raise.**

## Why

A **bluff-catcher** is a hand that beats every bluff and loses to every real bet: a second-best pair on the river, for example. Whether to call depends only on how often the bettor bluffs.

From pot odds: you call B to win P + B, so you need to win B ÷ (P + 2B) of the time. Your hand only beats bluffs, so that is the share of their bets that must be bluffs.

| Bet (share of pot) | Bluffs needed to call |
| --- | --- |
| 50% | 25% |
| 75% | 30% |
| 100% | 33% |
| 150% | 37.5% |

When both players play perfectly, the bettor bluffs just often enough that calling and folding are worth the same, and the caller calls just often enough (MDF) that bluffs break even. Then which hands call comes down to **blockers**: call with hands that make their real bets less likely, and do not make their bluffs less likely.

Real low-stakes players don't bluff that often. They **bluff the river too little**, especially with big bets and raises. If a player bluffs 15% of the time when you need 30%, every call loses money, whatever your hand. Fold more bluff-catchers against them, and keep calling against the rare player who bluffs too much.

## Worked example

The pot is **18bb** on the river and the button bets **13.5bb** (75% of the pot). You hold **K♥ 9♣** on **K♠ 8♦ 3♥ 7♣ 2♠**: a pair of kings with a weak kicker.

- You need 13.5 ÷ (18 + 27) = **30%** bluffs.
- Against a perfect player, a weak king is in the middle of your hands and calls.
- Against a typical low-stakes regular who rarely bluffs big rivers, you lose to most of their real bets (better kings, three of a kind, two pair), and their bluffs fall short of 30%. **Fold.**

## Play it

Bluff-catcher deals solved river bets: call or fold. Exploit mode replays similar spots against a player with a named habit.
