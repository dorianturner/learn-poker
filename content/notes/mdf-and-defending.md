---
stage: 3
games: [bb-vs-cbet]
prerequisites: [pot-odds-and-equity, c-bet-sizing]
---
## The rule

**Minimum defence frequency (MDF) = pot ÷ (pot + bet).** Defend at least that share of your range (call or raise), or the bettor profits by betting any two cards.

## Why

A bluff with no equity risks the bet to win the pot. It breaks even when the defender folds bet ÷ (pot + bet) of the time. If you fold more than that, every bluff makes money. So to make pure bluffs unprofitable you must continue with at least

> MDF = pot ÷ (pot + bet)

| Bet size | MDF |
| --- | --- |
| 25% pot | 80% |
| 33% pot | 75% |
| 50% pot | 67% |
| 75% pot | 57% |
| 100% pot | 50% |

MDF is a ceiling for folding, not a rule to follow blindly. The bettor's hands are not pure bluffs: they have equity, and you are out of position, so in practice the big blind often folds **more** than MDF against small c-bets (it folds about 35% against a third-pot bet on K83 rainbow in this course's solves), but not much more. Against low-stakes players who bluff too little, folding more is correct (see the Exploits stage).

Which hands defend? Any pair, any draw, overcards with a backdoor draw, and a few check-raises with your strongest hands and best draws.

## Worked example

Button bets **1.8bb into 5.5bb** (33%) on **K♦ 8♠ 3♥**. You are in the big blind.

- MDF = 5.5 ÷ (5.5 + 1.8) = **75%**.
- Continue with: all 8x and 3x, all Kx, small pairs, gutshots like T9 and 76, Q♦J♦-type backdoor hands, and A-high with backdoors.
- Fold: the weakest hands with no pair and no draw, such as 5♣2♣ or T♠4♦.
- Raise: sets, two pair, some strong Kx and some draws.

## Play it

BB vs c-bet puts you in the big blind facing a solved c-bet. Fold, call or raise.
