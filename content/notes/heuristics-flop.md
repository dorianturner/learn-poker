---
stage: 3
games: [btn-vs-bb-flop, bb-vs-cbet]
prerequisites: [board-textures, c-bet-sizing, mdf-and-defending]
---
## The rule

**Look at the board before your cards. Whoever the board helps bets more often. Whoever has more of the very best hands bets bigger. And when you face a bet, fold a bit more than the textbook minimum says.**

The numbers below are averages from the solves where the raiser acts last after the flop (UTG, HJ, CO or the button against the big blind), over every solved flop of each kind. The raiser can check, bet {{bet btn-bb-srp flop_ip 0}} of the pot, or bet {{bet btn-bb-srp flop_ip 1}}.

## The heuristics

1. **Paired flops: bet small, very often.** The raiser bets the small size on {{mix ip-srp x paired 1}} of paired flops, the big size on only {{mix ip-srp x paired 2}}, and checks the rest. These boards rarely help anyone, so a small bet makes the caller give up a lot.
2. **Dry king- to jack-high flops: bet, mostly small.** The raiser checks only {{mix ip-srp x high-dry 0}} and bets small {{mix ip-srp x high-dry 1}}.
3. **Dry ace-high flops: bet most, often big.** Checks {{mix ip-srp x a-high-dry 0}}, bets big {{mix ip-srp x a-high-dry 2}}. You have far more aces than the caller, so you can make the aces it does have pay.
4. **Flops of one suit: check most.** Checks {{mix ip-srp x monotone 0}}. Anyone might already have a flush, so nobody has a big edge; when you bet, bet small.
5. **Low and middle flops: check more than half.** Checks {{mix ip-srp x low 0}} of low flops and {{mix ip-srp x middle 0}} of middle ones. These cards hit the big blind's small pairs and connected suited hands. When you do bet, bet big ({{mix ip-srp x middle 2}} big on middle flops), with high pairs, three of a kind and strong draws.
6. **More of the best hands → bet big. Stronger overall → bet small.** If you hold many more of the very best hands, bet big to grow the pot. If you are just a little ahead with everything, bet small and often.
7. **Bet strong hands and bluffs; check the middle.** Hands that want two bets of value, or that could easily be outdrawn, bet. Hands that only hope to win at showdown (second pair, ace-high) mostly check. Bluff with hands that could still make a flush or straight with two more cards.
8. **Fold a bit more than MDF.** The minimum defence frequency says to keep playing pot ÷ (pot + bet) of your hands: 75% against a third-pot bet, 57% against three-quarters. The solve folds {{mix ip-srp x-b0 any 0}} against the small bet and {{mix ip-srp x-b1 any 0}} against the big one, more than MDF's 25% and 43%, because the big blind acts first for the rest of the hand and many of its hands won't reach showdown anyway.
9. **Raise on flops that suit you.** Facing the small bet, the big blind raises {{mix ip-srp x-b0 low 2}} on low flops and {{mix ip-srp x-b0 paired 2}} on paired flops, but only {{mix ip-srp x-b0 monotone 2}} on flops of one suit.
10. **Against a big bet, fold more and raise less.** A big bet means a stronger hand: the big blind raises {{mix ip-srp x-b1 any 2}} against it, compared with {{mix ip-srp x-b0 any 2}} against the small one.

## Worked example

The button raises, the big blind calls, and the flop is **T♣ T♦ 4♥**, checked to you. The board is paired: bet {{bet btn-bb-srp flop_ip 0}} with almost everything, including hands like A♠ 6♠ that have no pair.

The same pot on **8♥ 7♥ 5♣**: a middle flop, connected, two of a suit. Check most hands. Bet {{bet btn-bb-srp flop_ip 1}} with high pairs, three of a kind and big draws such as A♥ 9♥ or J♥ T♥.

## Where they break

When you raised but act first after the flop, check more on every kind of flop. With three or more players, bet much less, and only with strong hands and draws. Against players who fold too much, bet small with everything; against players who never fold, cut the bluffs.

## Sources

The numbers come from this platform's postflop solves. The rules match published solver studies, such as GTO Wizard's flop reports and the VIP Grinders guide to range advantage, which show the raiser betting much less on flops of one suit and connected flops.

## Play it

C-bet or check deals solved flops as the raiser; Defend vs c-bet deals them from the big blind.
