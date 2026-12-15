---
stage: 4
games: [barrel-or-give-up, river-bluff-or-check, bluff-catcher]
prerequisites: [turn-barrels-and-card-classes, river-bluffs-and-blockers, bluff-catching]
---
## The rule

**With each card, bet more with your strongest hands and your bluffs, and check your medium hands. On the river, pick bluffs by which cards they hold, and call with medium hands only when the price is right.**

The numbers come from the button vs big blind solve, after the button bet {{bet btn-bb-srp flop_ip 0}} on the flop and was called.

## The heuristics

1. **Most turns, keep betting.** The button checks back only {{mix btn-bb-srp x-b0-c-*-x any 0}} of turns: having your flop bet called is no reason to stop.
2. **Slow down when the turn pairs the board.** That turn is checked {{mix btn-bb-srp x-b0-c-*-x pairs-board 0}} of the time, more than any other. It rarely changes who is ahead, so bluffs give up and good hands keep the pot smaller.
3. **High turn cards are good to bet.** A card higher than the board is checked only {{mix btn-bb-srp x-b0-c-*-x overcard 0}}: the raiser has more of the high cards.
4. **A turn that completes a draw is not a reason to stop.** Turns that complete straights are checked {{mix btn-bb-srp x-b0-c-*-x straightening 0}} and flush cards {{mix btn-bb-srp x-b0-c-*-x flush-completing 0}}, about as often as blanks ({{mix btn-bb-srp x-b0-c-*-x brick 0}}). What changes is which hands bet: those that made the draw, those holding its cards, and those that picked up a new draw.
5. **Bluff the turn with hands that can still improve.** Straight and flush draws, and high cards with a chance of one, make good bets. A hand with no way to improve mostly gives up.
6. **On the river, bluff as often as the price allows.** If you bet B into a pot of P, your opponent needs to win B ÷ (P + 2B) of the time, and that is also the share of your bets that can be bluffs: a third with a pot-sized bet, 30% with three-quarters of the pot.
7. **Bluff with hands that don't hold your opponent's folding cards.** Their folding hands are usually missed draws. If you hold cards from the same draw, they have fewer missed draws to fold, so pick a different weak hand to bluff with. Holding a card from their best calling hands is a bonus.
8. **Call river bets at about the price, no more.** The big blind folds {{mix btn-bb-srp x-b0-c-*-x-b0-c-*-x-b0 any 0}} to a {{bet btn-bb-srp river_ip 0}} river bet (MDF, the most you can fold, says 43%) and {{mix btn-bb-srp x-b0-c-*-x-b0-c-*-x-b1 any 0}} to a {{bet btn-bb-srp river_ip 1}} bet (MDF says 60%). On the river, MDF is close to right.
9. **Choose which medium hands call by the cards they hold.** Call with hands that hold cards from the bettor's strong hands, and that don't hold cards from their bluffs. If you hold a card of the flush that missed, they are less likely to be bluffing with that flush draw.
10. **Bet more than the pot when you can have the best hand and they can't.** If you would hold the best hands on this line and your opponent would have raised theirs earlier, a very big bet makes their best remaining hands pay.

## Worked example

You bet {{bet btn-bb-srp flop_ip 0}} on **K♠ 8♥ 4♣** with **Q♥ J♥** (two cards higher than the 8 and a chance of a flush) and were called. The turn is the **8♣**: it pairs the board. You have no pair and no draw: check. If the turn had been the **T♥**, you would have a straight draw and a flush draw: bet.

## Where they break

Low-stakes players bluff the river far less than the solve does, so against someone you know nothing about, fold more of your weakest calls (see the Exploits heuristics). Against a player who bluffs a lot, call more.

## Sources

The numbers come from this platform's postflop solves. The rules on blockers and choosing bluffs follow GTO Wizard's articles on blockers and turn barrels.

## Play it

Barrel or give up deals turns, River bluff or check deals rivers with missed draws, and Bluff-catcher deals river bets to call or fold.
