---
stage: 2
games: [open-or-fold, seat-btn]
prerequisites: [positions-and-action-order]
---
## The rule

**Opening ranges widen from UTG to the button.** When it folds to you, raise or fold. Don't limp. The charts here raise to **{{size rfi-utg raise}}** from UTG and the hijack, **{{size rfi-co raise}}** from the cutoff and button, and **{{size rfi-sb raise}}** from the small blind.

## Why

Each seat further round the table has fewer players left to act and more chance of playing the flop in position, so it can open more hands profitably. The hands opened at least half the time:

| Seat | Opens | Range, or what it adds to the seat before |
| --- | --- | --- |
| UTG | {{share rfi-utg raise}} | {{range rfi-utg raise}} |
| HJ | {{share rfi-hj raise}} | adds {{adds rfi-hj rfi-utg raise}} |
| CO | {{share rfi-co raise}} | adds {{adds rfi-co rfi-hj raise}} |
| BTN | {{share rfi-btn raise}} | adds {{adds rfi-btn rfi-co raise}} |
| SB | {{share rfi-sb raise}} | raise or fold against the big blind only |

Raising rather than calling (limping) wins the blinds outright when everyone folds, builds the pot with your best hands, and keeps the initiative. A {{size rfi-btn raise}} open risks {{size rfi-btn raise}} to win 1.5bb, so it shows an immediate profit if everyone folds often enough, before counting what you win after the flop.

Suited and connected hands climb the list faster than their raw strength suggests, because they make flushes and straights that win big pots. Offsuit hands with a weak kicker, like K4o or Q7o, are the first to go: they make second-best pairs.

The table is filled from the 6-max, 100bb charts this course trains (from Leakproof, a free solver-based set). Every seat's full chart, in colour and with a reason for each hand, is in the 6-max charts: [UTG](/charts/utg), [HJ](/charts/hj), [CO](/charts/co), [BTN](/charts/btn), [SB](/charts/sb), [BB](/charts/bb).

## Worked example

You hold **K♠ 7♠**.

- **UTG**: **{{play K7s rfi-utg}}**. Five players are left to act, and a weak king is often dominated when one of them continues.
- **HJ**: **{{play K7s rfi-hj}}**, to {{size rfi-hj raise}}. One fewer player behind is enough.
- **BTN**: **{{play K7s rfi-btn}}**, and so is K2s: **{{play K2s rfi-btn}}**.

You hold **A♦ 4♣** (A4 offsuit). UTG: **{{play A4o rfi-utg}}**. HJ: **{{play A4o rfi-hj}}**. CO: **{{play A4o rfi-co}}**. BTN: **{{play A4o rfi-btn}}**: with only the blinds behind, any ace is often the best hand.

## Play it

Open or fold drills the charts one hand at a time. Paint the range has you draw a whole opening range on the 13×13 grid.
