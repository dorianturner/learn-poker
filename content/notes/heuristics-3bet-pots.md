---
stage: 5
games: [3bet-pot-flop]
prerequisites: [spr-and-commitment, playing-3-bet-pots]
---
## The rule

**In a re-raised (3-bet) pot the stacks are small next to the pot. Decide on the flop whether you will go all-in. As the re-raiser, bet more often and smaller. Don't fold top pair when there is little money left behind.**

The numbers come from the solve where the button re-raises the cutoff and is called: the flop pot is {{spot-pot btn-co-3bp}} with {{spot-stack btn-co-3bp}} behind, so the stack is {{spr btn-co-3bp}} times the pot (the **SPR**). In a pot raised once it is {{spr btn-bb-srp}}.

## The heuristics

1. **Know the SPR before you act.** SPR = the stack left ÷ the pot on the flop. The lower it is, the weaker the hand you can go all-in with: below about 3, top pair is enough; up to about 6, a high pair or top pair with a good kicker usually is; above 10, you want two pair or better.
2. **The re-raiser bets most flops.** The button checks only {{mix btn-co-3bp x any 0}} of flops: its hands (high pairs, ace-king, ace-queen) are much stronger than the caller's.
3. **…and almost every dry high flop.** It checks {{mix btn-co-3bp x high-dry 0}} of dry king- to jack-high flops and {{mix btn-co-3bp x a-high-dry 0}} of dry ace-high ones.
4. **Check more on wet, middle and low boards.** It checks {{mix btn-co-3bp x middle 0}} of middle flops and {{mix btn-co-3bp x low 0}} of low ones: the caller's pairs and connected suited hands hit these.
5. **Bet smaller: the pot is already big.** The solve uses {{bet btn-co-3bp flop_ip 0}} and {{bet btn-co-3bp flop_ip 1}} of the pot, against {{bet btn-bb-srp flop_ip 0}} and {{bet btn-bb-srp flop_ip 1}} in a pot raised once. A quarter of a re-raised pot is already a lot of chips.
6. **Size your bets to get all-in by the river.** Bet the same share of the pot on each street, so the last bet is all-in. At an SPR of 4, two pot-sized bets do it. In this re-raised pot (SPR {{spr btn-co-3bp}}), three bets of {{geo btn-co-3bp 3}} of the pot do it; in a pot raised once (SPR {{spr btn-bb-srp}}), it takes three bets of {{geo btn-bb-srp 3}}.
7. **As the caller, you rarely have the very best hands.** You only called the re-raise, so you seldom hold aces or kings (you would have re-raised again). Keep playing with pairs and good draws; raise rarely, and only with three of a kind, two pair and your best draws.
8. **Pots re-raised twice (4-bet) are all-in or fold.** With an SPR near 1, top pair or any strong draw goes all-in on the flop.

## Worked example

You re-raise the cutoff from the button with **Q♠ Q♣** and are called. The flop is **J♦ 7♠ 3♥**: dry and jack-high. The pot is {{spot-pot btn-co-3bp}} and you have {{spot-stack btn-co-3bp}} behind. Bet (the solve checks only {{mix btn-co-3bp x high-dry 0}} of dry king- to jack-high flops here), then keep betting the turn and river: with an SPR of {{spr btn-co-3bp}}, a high pair on a dry board is strong enough to go all-in, with three bets of about {{geo btn-co-3bp 3}} of the pot.

## Where they break

Deeper stacks (150bb or more) raise the SPR, and one pair goes back to keeping the pot small. Out of position as the re-raiser, check more, and check some strong hands too so your checks are not all weak.

## Sources

The numbers come from this platform's 3-bet pot solve. The SPR bands and equal-share bet sizing are standard ideas from *Professional No-Limit Hold'em* (Flynn, Mehta and Miller) and solver training sites.

## Play it

3-bet pot flop deals solved re-raised flops as the re-raiser.
