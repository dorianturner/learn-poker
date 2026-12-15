---
stage: 3
games: [btn-vs-bb-flop]
prerequisites: [board-textures]
---
## The rule

**On boards that rarely change, bet small. On boards with lots of draws, bet bigger, and less often.** A **c-bet** (continuation bet) is the player who raised before the flop betting again on the flop.

## Why

On a **static** board, few turn cards change who is ahead. A small bet, about {{bet btn-bb-srp flop_ip 0}} of the pot, is enough: it makes hands with nothing fold, it gets called by worse pairs, and it costs little when it fails. Because it is cheap, you can bet with a large share of your hands.

On a **dynamic** board, many turn cards change who is ahead, and your opponent has lots of draws. A bigger bet, about {{bet btn-bb-srp flop_ip 1}}, makes the draws pay more, protects your good hands, and builds the pot when you are ahead. Because it risks more, you bet fewer hands: your strong ones and your best draws. You check the rest.

The size also follows the advantages from the previous note: stronger overall without more of the best hands → small and often; more of the best hands → bigger.

Two sizes cover most spots: **{{bet btn-bb-srp flop_ip 0}} and {{bet btn-bb-srp flop_ip 1}}**. The games offer those two, plus checking.

## Worked example

You raise on the button and the big blind calls.

**A♠ 7♦ 2♣**, you hold **K♦ Q♣**. Few draws, and you have many more strong aces. Bet: the big blind folds lots of weak hands, and king-queen still has two cards that beat everything on the board except the ace.

**J♥ T♥ 8♣**, you hold **A♦ A♣**. Straight draws, flush draws and two pairs everywhere. Bet **{{bet btn-bb-srp flop_ip 1}}**: make the draws pay, and build a pot with a strong hand that many turn cards can hurt.

**J♥ T♥ 8♣**, you hold **6♠ 6♦**. Too weak to bet big, and too easily beaten to bet small: **check**.

## Play it

C-bet or check asks you to check, bet {{bet btn-bb-srp flop_ip 0}} or bet {{bet btn-bb-srp flop_ip 1}}, marked against the solve.
