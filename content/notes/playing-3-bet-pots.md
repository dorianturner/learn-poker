---
stage: 5
games: [3bet-pot-flop]
prerequisites: [spr-and-commitment, range-and-nut-advantage]
---
## The rule

**In 3-bet pots ranges are stronger and the SPR is lower, so the 3-bettor c-bets more often and smaller.**

## Why

When you 3-bet and get called, both ranges are narrower: yours is value hands plus a few suited bluffs; the caller's is pairs, suited broadways and strong aces that did not 4-bet.

Two things change compared with single-raised pots:

1. **Range advantage is larger on high boards.** The 3-bettor has all the AA, KK, QQ and AK; the caller usually 4-bets those or has fewer of them.
2. **The SPR is around 5**, so the pot grows quickly. A small c-bet of 25–33% still sets up a stack-off by the river, while keeping your weaker hands in the betting range.

So the standard plan is a **small c-bet with a large part of the range** on most boards, using {{bet btn-co-3bp flop_ip 1}} on boards where the caller's range connects (middling connected boards) or where you hold the nut advantage and want to grow the pot faster.

## Worked example

You 3-bet the cutoff from the button and they call. Pot {{spot-pot btn-co-3bp}}, stacks {{spot-stack btn-co-3bp}}.

**A♠ 8♦ 4♣.** You have every AK and AQ and most of the overpairs. The cutoff has few aces (it 4-bets AK, folds weak aces). Bet **{{bet btn-co-3bp flop_ip 0}}** with most of your range.

**8♥ 7♥ 5♣.** The cutoff flats 87s, 76s, 65s, 99–55 often; you have overpairs but no straights. Bet less often; when you bet, use **{{bet btn-co-3bp flop_ip 1}}** with overpairs and strong draws, and check many of your ace-high hands.

## Play it

3-bet pot flop puts you on the button as the 3-bettor: check, bet {{bet btn-co-3bp flop_ip 0}} or bet {{bet btn-co-3bp flop_ip 1}}, scored against solved strategies.
