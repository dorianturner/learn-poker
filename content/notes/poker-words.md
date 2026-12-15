---
stage: 1
games: []
prerequisites: []
---
## The rule

**Poker has its own vocabulary. You only need about thirty words to follow every note here.** Skim this page once, then come back whenever a word is unclear.

## The table

- **6-max**: a table of up to six players. **Heads-up**: just two.
- **Blinds**: two forced bets posted before the cards are dealt, so there is always something to win. The **small blind (SB)** posts half a big blind; the **big blind (BB)** posts one.
- **bb**: short for big blinds, the unit every amount here is measured in. "A 2.5bb raise" means 2.5 times the big blind. At a table with £0.25 blinds, 2.5bb is 62p.
- **Stack**: the chips a player has. **100bb** deep means everyone has 100 big blinds. The **effective stack** is the smaller of the two stacks in a hand, since that is all that can be won.
- **Button (BTN)**: the dealer seat. It acts last after the flop, which makes it the best seat. The other seats, in the order they act before the flop, are **UTG** ("under the gun", first to act), **HJ** (hijack) and **CO** (cutoff, just before the button).
- **Position**: acting after your opponent. **In position (IP)** means you act last; **out of position (OOP)** means you act first, which is a disadvantage.

## The cards

- **Hole cards**: your two private cards. **Board**: the five shared cards.
- **Flop, turn, river**: the first three shared cards, then the fourth, then the fifth. Each one starts a **street**, a round of betting.
- **Hand shorthand**: **AK** means an ace and a king. **s** means the same suit (**AKs**, "suited"), **o** means different suits (**AKo**, "offsuit"). **QQ** is a pair of queens in your hand.
- **Pair, overpair, top pair**: an **overpair** is a pocket pair higher than every card on the board (QQ on J-7-3); **top pair** pairs the highest board card.
- **Kicker**: your side card that breaks ties. With AK on a K-7-2 board you have top pair with an ace kicker.
- **Draw**: a hand that is not made yet but could be, such as four cards to a flush. **Outs** are the cards that complete it.
- **The nuts**: the best possible hand on that board.

## The betting

- **Open**: the first raise before the flop. **Limp**: just calling the big blind instead of raising.
- **3-bet, 4-bet**: a re-raise, then a re-raise of that. The big blind counts as the first bet, so the open is the second bet and a re-raise of it is the third: a 3-bet.
- **Shove / all-in**: betting your whole stack.
- **C-bet** (continuation bet): the player who raised before the flop betting again on the flop.
- **Barrel**: betting again on the next street.
- **Check-raise**: checking, then raising when your opponent bets.
- **Bet sizes** are given as a share of the pot. A "33% bet" into a 6bb pot is 2bb. An **overbet** is bigger than the pot.
- **Pot**: everything already bet. **SPR** (stack-to-pot ratio): the stack left divided by the pot on the flop. A low SPR means you are close to all-in.

## The thinking

- **Range**: every hand a player could have in a spot, given how they have played. You never know their exact cards, so you think about the range.
- **Equity**: how often a hand would win if all the cards were dealt out now. 60% equity means it wins about 6 times in 10.
- **Pot odds / price**: what a call costs compared with what you can win, written as the equity you need to break even.
- **EV** (expected value): what a play wins or loses on average if you made it many times.
- **Bluff**: a bet with a weak hand that hopes your opponent folds. **Value bet**: a bet with a strong hand that hopes to be called by worse. **Semi-bluff**: a bluff with a draw that can still improve.
- **Bluff-catcher**: a hand that beats bluffs but loses to every value bet. **Showdown value**: a weak hand that may still win if nobody bets.
- **Blocker**: a card you hold that makes some of your opponent's hands impossible. Holding the A♠ means nobody else has it.
- **Board texture**: what the flop looks like. **Dry** boards have few draws (K♣ 7♦ 2♠); **wet** boards have many (J♥ T♥ 8♣). **Paired** boards have two of a rank; **monotone** boards are three of one suit.
- **Range advantage**: your range is stronger overall. **Nut advantage**: you have more of the very best hands.
- **Polarised**: a range of very strong hands and bluffs, with nothing in between. **Merged**: strong and medium hands together.
- **MDF** (minimum defence frequency): how much of your range you must keep (call or raise) against a bet, so that bluffing you with anything does not automatically make money.
- **Solver / solve**: a program that works out the strategy neither player can improve on (game theory optimal, **GTO**, or **equilibrium**). The charts and postflop answers here come from one.
- **Exploit**: changing that strategy to win more from a player who makes a predictable mistake. **Pool**: all the players you meet at your stake, taken together.
- **HUD**: software that shows an opponent's statistics next to their seat, such as **VPIP** (how often they play a hand) and **PFR** (how often they raise before the flop).
- **Tilt**: playing worse because of emotion, usually after losing.

## Worked example

A hand history line, translated:

> *UTG opens 2bb, BTN 3-bets to 7.5bb, UTG calls. Flop K♠ 7♦ 2♣, SPR about 6. UTG checks, BTN c-bets 25%, UTG folds.*

The first player to act raised to 2 big blinds. The button re-raised to 7.5 big blinds, and the first player called. The flop came king, seven, two of different suits: a dry board. Each player had about six pots' worth of chips left behind. The first player checked, the button bet a quarter of the pot, and the first player folded.

## Play it

There is no game for this page. Come back to it whenever a word in another note is unclear.
