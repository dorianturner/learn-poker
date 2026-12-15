---
stage: 8
games: [hu-preflop, hu-cbet, hu-defend]
prerequisites: [blind-vs-blind]
---
## The rule

**Heads-up, the button plays almost every hand and the big blind defends most of them. Fold far less than at a 6-max table.**

## Why

With two players, the button is also the small blind. It acts first before the flop and **last on every street after it**, so it has position for the whole hand. Every hand you fold costs you a blind, and you post one every hand, so tight play bleeds money fast.

In this platform's heads-up solve (100bb, no rake), the button:

- **raises {{share hu-sb-open raise}}** of hands to {{size hu-sb-open raise}},
- **limps {{share hu-sb-open limp}}** (completes to 1bb), and
- **folds only {{share hu-sb-open fold}}**.

Limping is fine heads-up, unlike in the 6-max small blind, because you keep position after the flop. You limp hands that play well but hate facing a 3-bet, and some strong hands to trap.

The big blind faces a {{size hu-sb-open raise}} raise and calls {{tocall hu-bb-vs-open}} more to make a {{potafter hu-bb-vs-open}} pot, so it needs {{price hu-bb-vs-open}} equity, and almost every hand has that against a wide range. It **defends {{share hu-bb-vs-open defend}}**: calls {{share hu-bb-vs-open call}} and 3-bets {{share hu-bb-vs-open 3bet}}. After a limp it raises {{share hu-bb-vs-limp raise}} and checks the rest.

Facing a 3-bet, the button calls {{share hu-sb-vs-3bet call}} and shoves all-in {{share hu-sb-vs-3bet allin}}; at 100bb a small 4-bet does no better than the shove.

## Worked example

You are on the button with **J♦ 4♣**. At a 6-max table this is a fold from every seat (button: **{{play J4o rfi-btn}}**). Heads-up it is a hand you play: the solve says **{{play J4o hu-sb-open}}**.

You are in the big blind with **Q♠ 5♥** facing a {{size hu-sb-open raise}} raise. You need {{price hu-bb-vs-open}} equity, Q5o has {{eq Q5o hu-sb-open raise}} against the {{share hu-sb-open raise}} raising range, and folding gives up your blind every time. The solve: **{{play Q5o hu-bb-vs-open}}**.

## After the flop

Ranges are wide, so any pair is worth more than at a 6-max table, and top pair is often the best hand. The big blind can defend a lot against small bets, because the price is good and the button's range is wide. The flop games show how often each side bets and defends on each kind of board.

## Play it

Heads-up preflop drills every decision from both seats; Heads-up button and Heads-up big blind drill one seat at a time, and the heads-up charts for the [button](/charts/hu-btn) and [big blind](/charts/hu-bb) show both seats' ranges. Heads-up c-bet and Heads-up defend play the flop from each side.
