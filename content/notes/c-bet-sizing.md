---
stage: 3
games: [btn-vs-bb-flop]
prerequisites: [board-textures]
---
## The rule

**C-bet small on static boards, larger on dynamic boards.** A continuation bet (c-bet) is the preflop raiser betting the flop.

## Why

On a **static** board, the turn rarely changes who is ahead. A small bet (about {{bet btn-bb-srp flop_ip 0}} of the pot) is enough: it denies a little equity to overcards, gets called by worse pairs, and is cheap when it fails. Because it is cheap, you can bet a large part of your range.

On a **dynamic** board, many turn cards change the best hand, and your opponent has many draws. A bigger bet (about {{bet btn-bb-srp flop_ip 1}}) charges draws more, protects your made hands, and builds a pot for when you have the best hand. Because a big bet risks more, you bet fewer hands: your strong ones and your best draws, and you check more.

The size also follows from the advantages: range advantage without the nuts calls for small and often; nut advantage calls for bigger.

In practice, two sizes cover most spots: **{{bet btn-bb-srp flop_ip 0}} and {{bet btn-bb-srp flop_ip 1}}**. The games use those two, plus checking.

## Worked example

You open the button and the big blind calls.

**A♠ 7♦ 2♣**, you hold **K♦ Q♣**. Static board, big range advantage. Bet **{{bet btn-bb-srp flop_ip 0}}**: the big blind folds many weak hands, and KQ has two overcards to everything but the ace.

**J♥ T♥ 8♣**, you hold **A♦ A♣**. Dynamic: straight draws, flush draws and two pair everywhere. Bet **{{bet btn-bb-srp flop_ip 1}}**: you charge the draws and build a pot with a strong hand that is vulnerable on most turns.

**J♥ T♥ 8♣**, you hold **6♠ 6♦**. Too weak to bet big and too vulnerable to bet small: **check**.

## Play it

BTN vs BB flop and CO vs BB flop ask you to check, bet {{bet btn-bb-srp flop_ip 0}} or bet {{bet btn-bb-srp flop_ip 1}}, scored against solved strategies.
