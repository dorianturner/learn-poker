---
stage: 5
games: [3bet-pot-flop]
prerequisites: [spr-and-commitment, range-and-nut-advantage]
---
## The rule

**In re-raised (3-bet) pots both players' hands are stronger and the stacks are small next to the pot, so the re-raiser bets the flop more often and uses smaller sizes.**

## Why

When you re-raise and get called, both players have fewer, stronger hands. Yours are good hands plus a few suited bluffs. The caller's are pairs, suited high cards and strong aces that did not re-raise again.

Two things change compared with a pot that was raised once:

1. **On high boards, the re-raiser is even further ahead.** It has all the aces, kings, queens and ace-kings; the caller usually re-raises again with those, or has fewer of them.
2. **The SPR is about {{spr btn-co-3bp}}**, so the pot grows fast. A bet of a quarter to a third of the pot still sets up an all-in by the river, while letting your weaker hands bet too.

The solve offers {{bet btn-co-3bp flop_ip 0}} and {{bet btn-co-3bp flop_ip 1}}. It bets most flops, and checks more on middling, connected boards that hit the caller's hands.

## Worked example

You re-raise the cutoff from the button and they call. The pot is {{spot-pot btn-co-3bp}} and the stacks are {{spot-stack btn-co-3bp}}.

**A♠ 8♦ 4♣.** You have every ace-king and ace-queen and most of the high pairs. The cutoff has few aces (it re-raises ace-king and folds weak aces). Bet with almost everything: the solve checks only {{mix btn-co-3bp x a-high-dry 0}} of dry ace-high flops, and bets the bigger {{bet btn-co-3bp flop_ip 1}} more than the smaller {{bet btn-co-3bp flop_ip 0}} ({{mix btn-co-3bp x a-high-dry 2}} against {{mix btn-co-3bp x a-high-dry 1}}).

**8♥ 7♥ 5♣.** The cutoff calls re-raises with 8-7, 7-6 and 6-5 suited and pairs from fives to nines; you have high pairs but no straights. Bet less often (the solve checks {{mix btn-co-3bp x middle 0}} of middle flops). When you bet, use **{{bet btn-co-3bp flop_ip 1}}** with high pairs and strong draws, and check many of your ace-high hands.

## Play it

3-bet pot flop puts you on the button as the re-raiser: check, bet {{bet btn-co-3bp flop_ip 0}} or bet {{bet btn-co-3bp flop_ip 1}}, marked against the solve.
