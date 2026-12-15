---
stage: 8
games: [hu-preflop, hu-cbet, hu-defend]
prerequisites: [blind-vs-blind]
---
## The rule

**With only two players, the button plays almost every hand and the big blind plays most of them too. Fold far less than at a six-player table.**

## Why

With two players, the button is also the small blind. It acts first before the flop, then **last on every round after it**, so it has the better seat for the whole hand. You post a blind every single hand, so folding a lot loses money fast.

In this platform's heads-up solve (100bb, no rake), the button:

- **raises {{share hu-sb-open raise}}** of hands to {{size hu-sb-open raise}},
- **limps {{share hu-sb-open limp}}** (completes to 1bb), and
- **folds only {{share hu-sb-open fold}}**.

Limping (just calling the big blind) is fine here, unlike from the small blind at a six-player table, because the button still acts last after the flop. It limps hands that play well but hate facing a re-raise, and some strong hands to set a trap.

The big blind faces a {{size hu-sb-open raise}} raise and calls {{tocall hu-bb-vs-open}} more to make a {{potafter hu-bb-vs-open}} pot, so it needs to win {{price hu-bb-vs-open}} of the time, and almost every hand does that against the button's many hands. It **plays {{share hu-bb-vs-open defend}}**: calls {{share hu-bb-vs-open call}} and re-raises {{share hu-bb-vs-open 3bet}}. After a limp it raises {{share hu-bb-vs-limp raise}} and checks the rest.

Facing a re-raise, the button calls {{share hu-sb-vs-3bet call}} and goes all-in {{share hu-sb-vs-3bet allin}}; with 100bb stacks, a smaller re-raise does no better than going all-in.

## Worked example

You are on the button with **J♦ 4♣**. At a six-player table this is a fold from every seat (button: **{{play J4o rfi-btn}}**). Heads-up you play it: the solve says **{{play J4o hu-sb-open}}**.

You are in the big blind with **Q♠ 5♥** facing a {{size hu-sb-open raise}} raise. You need to win {{price hu-bb-vs-open}} of the time, queen-five offsuit wins {{eq Q5o hu-sb-open raise}} against the {{share hu-sb-open raise}} of hands the button raises, and folding gives up your blind every time. The solve: **{{play Q5o hu-bb-vs-open}}**.

## After the flop

Both players hold many weak hands, so any pair is worth more than at a six-player table, and top pair is often the best hand. The big blind can keep playing a lot against small bets, because the call is cheap and the button bets with so many hands. The flop games show how often each side bets and defends on each kind of board.

## Play it

Heads-up preflop drills every decision from both seats; Heads-up button and Heads-up big blind drill one seat at a time, and the heads-up charts for the [button](/charts/hu-btn) and [big blind](/charts/hu-bb) show both seats' ranges. Heads-up c-bet and Heads-up defend play the flop from each side.
