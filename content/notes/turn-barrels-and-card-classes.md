---
stage: 4
games: [barrel-or-give-up]
prerequisites: [c-bet-sizing, mdf-and-defending]
---
## The rule

**After your flop bet is called, keep betting most turns. Slow down when the turn pairs the board.** Let the card decide which hands bet: strong hands, draws that got better, and hands holding the cards the turn completes.

## Why

When your flop bet is called, your opponent's hands are stronger than before: they have folded their worst. The turn card decides who it helps. Sort turn cards into kinds (the numbers are from the button vs big blind solve, after the button bet {{bet btn-bb-srp flop_ip 0}} on the flop and was called):

- **Overcards** (a card higher than everything on the board, such as an ace or king on a queen-high flop) help the raiser, who has more high cards. The button checks only {{mix btn-bb-srp x-b0-c-*-x overcard 0}} of them.
- **Cards that complete straights** (a 6 on 9-8-4) help the caller, who plays many middling connected hands. The button still bets about as often (it checks {{mix btn-bb-srp x-b0-c-*-x straightening 0}}), but with different hands: the straights it made and hands holding the straight cards, not hands with nothing.
- **Cards that complete flushes** help whoever has more flush draws. The button checks {{mix btn-bb-srp x-b0-c-*-x flush-completing 0}}, about as often as other turns, and bets its flushes and its high cards of that suit.
- **Cards that pair the board** are the turn the button checks most: {{mix btn-bb-srp x-b0-c-*-x pairs-board 0}} of the time. The pair rarely changes who is ahead, so bluffs give up.
- **Blanks** (a 2 on K-8-4 of different suits) change nothing. Strong hands keep betting; hands with nothing mostly give up, because your opponent now holds pairs that will not fold to a blank. The button checks {{mix btn-bb-srp x-b0-c-*-x brick 0}}.

The turn is also when a hand can **gain** a draw. A hand that picked up a flush draw or straight draw becomes a good bet, even if it would have checked on the flop.

The solve's turn sizes are {{bet btn-bb-srp turn_ip 0}} for most bets and {{bet btn-bb-srp turn_ip 1}} (bigger than the pot) when you hold many more of the best hands, for example when the turn makes your strongest hands stronger and your opponent cannot have them.

## Worked example

You raised on the button, bet {{bet btn-bb-srp flop_ip 0}} on **K♦ 8♠ 3♥** and were called.

- **Turn A♣:** a card higher than the board that helps you far more than the big blind (you have ace-king, aces and ace-eight suited; the big blind re-raised most of its strong aces). **Keep betting.**
- **Turn 7♥:** gives the big blind straight draws with 7-6 and 9-6, and two pairs with 8-7 and 7-3. Bet your strong hands and your new draws; check hands with nothing.
- **Turn 2♠:** a blank. Keep betting a king or better; give up hands with no pair and no draw.

## Play it

Barrel or give up asks you to check, bet {{bet btn-bb-srp turn_ip 0}} or bet {{bet btn-bb-srp turn_ip 1}} on solved turns.
