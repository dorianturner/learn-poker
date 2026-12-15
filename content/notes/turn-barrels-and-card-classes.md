---
stage: 4
games: [barrel-or-give-up]
prerequisites: [c-bet-sizing, mdf-and-defending]
---
## The rule

**Barrel turn cards that help your range or complete nothing for your opponent; give up your bluffs on bricks that change nothing.** Keep betting with value and with draws that picked up equity.

## Why

After a flop c-bet is called, the caller's range is stronger than before: it has folded its worst hands. The turn card decides who it helps.

Sort turn cards into classes:

- **Overcards to the board** (an A or K on a Q-high board): help the preflop raiser, who has more big cards. Good barrel cards.
- **Cards that pair the top card**: mostly good for the raiser, whose range holds more top pairs.
- **Low cards that connect** (a 6 on 9-8-4): complete straights and two pair for the caller, who defended many middling suited and connected hands. Bad barrel cards.
- **Flush-completing cards**: help whoever holds more flush draws; when the caller has more of them, the raiser slows down.
- **Bricks** (a 2 on K-8-4 rainbow): change nothing. The bettor's value hands keep betting; air with no equity mostly gives up, because the caller's range is now made of pairs that will not fold to a brick.

The turn is also where **equity gained** matters. A hand that picked up a flush draw or straight draw on the turn becomes a good semi-bluff even if it was a give-up on the flop.

Sizes in the solves: {{bet btn-bb-srp turn_ip 0}} for range bets on good cards, {{bet btn-bb-srp turn_ip 1}} (an overbet) when you have a strong nut advantage, for example when the turn makes the top end of your range stronger and your opponent's capped.

## Worked example

You opened the button, bet {{bet btn-bb-srp flop_ip 0}} on **K♦ 8♠ 3♥** and were called.

- Turn **A♣**: an overcard that hits your range (AK, AA, A8s) far more than the big blind's (it 3-bets most strong aces). **Good** barrel card.
- Turn **7♥**: a low card that gives the big blind 76s, 97s and 87 straight draws and two-pair chances. **Bad** for your bluffs; bet your strong hands, check your air.
- Turn **2♠**: a brick. Keep betting top pair and better; give up air without any draw.

## Play it

Turn card sort shows flop, line and turn: say good or bad barrel card. Barrel or give up asks for check, {{bet btn-bb-srp turn_ip 0}} or {{bet btn-bb-srp turn_ip 1}} on solved turns.
