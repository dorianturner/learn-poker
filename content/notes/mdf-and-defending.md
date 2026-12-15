---
stage: 3
games: [bb-vs-cbet]
prerequisites: [pot-odds-and-equity, c-bet-sizing]
---
## The rule

**Against a bet, keep playing (call or raise) with at least pot ÷ (pot + bet) of your hands.** This is the **minimum defence frequency (MDF)**. Fold more than that, and your opponent makes money betting with any two cards.

## Why

A pure bluff risks the bet to win the pot. It breaks even when you fold bet ÷ (pot + bet) of the time. Fold more often than that, and every bluff makes money. So to stop bluffs being free money, you must keep playing at least

> MDF = pot ÷ (pot + bet)

| Bet (share of pot) | Keep playing at least |
| --- | --- |
| 25% | 80% |
| 33% | 75% |
| 50% | 67% |
| 75% | 57% |
| 100% | 50% |

Treat MDF as a limit on folding, not a target. The bettor's weak hands are not pure bluffs: they can still improve. And you act first after this, so some of your hands will not reach showdown anyway. So in practice the big blind folds **a bit more** than MDF against small flop bets. In this course's solves, facing a third-pot bet on dry king- to jack-high flops, it folds {{mix btn-bb-srp x-b0 high-dry 0}}, against MDF's 25%. Against low-stakes players who rarely bluff, folding more still is right (see the Exploits stage).

Which hands keep playing? Any pair, any draw, two high cards with a chance of a backdoor draw (needing two more cards of a suit or straight), and a few raises with your strongest hands and best draws.

## Worked example

The button bets a third of the pot on **K♦ 8♠ 3♥**. You are in the big blind.

- MDF = 1 ÷ (1 + ⅓) = **75%**.
- **Keep playing:** any king, eight or three; small pairs; draws like T-9 and 7-6; hands like Q♦ J♦ that could make a flush or straight with two more cards; and ace-high with a backdoor draw.
- **Fold:** the weakest hands with no pair and no draw, such as 5♣ 2♣ or T♠ 4♦.
- **Raise:** three of a kind, two pair, some strong kings and some draws.

## Play it

Defend vs c-bet puts you in the big blind facing a solved c-bet: fold, call or raise.
