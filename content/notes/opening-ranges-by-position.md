---
stage: 2
games: [open-or-fold, seat-btn]
prerequisites: [positions-and-action-order]
---
## The rule

**Play more hands the closer you sit to the button.** When everyone before you has folded, either raise or fold: don't just call (limp). The charts here raise to **{{size rfi-utg raise}}** from UTG and the hijack, **{{size rfi-co raise}}** from the cutoff and button, and **{{size rfi-sb raise}}** from the small blind.

## Why

The further round the table you sit, the fewer players are left to act behind you, and the more often you will act last after the flop. Both make more hands worth playing. The hands each seat raises at least half the time:

| Seat | Raises | Hands, or what it adds to the seat before |
| --- | --- | --- |
| UTG | {{share rfi-utg raise}} | {{range rfi-utg raise}} |
| HJ | {{share rfi-hj raise}} | adds {{adds rfi-hj rfi-utg raise}} |
| CO | {{share rfi-co raise}} | adds {{adds rfi-co rfi-hj raise}} |
| BTN | {{share rfi-btn raise}} | adds {{adds rfi-btn rfi-co raise}} |
| SB | {{share rfi-sb raise}} | only the big blind left to beat |

How to read the hand lists: **55+** means fives or any higher pair; **A2s+** means any suited ace; **K9s+** means suited king-nine or better; **A8o–A7o** means ace-eight and ace-seven offsuit.

Why raise rather than limp? A raise wins the blinds straight away when everyone folds, builds a bigger pot with your good hands, and leaves you as the one betting. A {{size rfi-btn raise}} raise from the button risks {{size rfi-btn raise}} to win the 1.5bb in the blinds, so it already makes money if everyone folds often enough, before you count what you win after the flop.

Suited hands get raised from earlier seats than the same cards offsuit, because they can make flushes. Offsuit hands with a weak second card, like K4o or Q7o, are the first to go: when they pair, someone often has the same pair with a better kicker.

The table comes from the 6-max, 100bb charts this course uses (from Leakproof, a free set built with a solver). Each seat's full chart, in colour and with a reason for every hand, is here: [UTG](/charts/utg), [HJ](/charts/hj), [CO](/charts/co), [BTN](/charts/btn), [SB](/charts/sb), [BB](/charts/bb).

## Worked example

You hold **K♠ 7♠**.

- **UTG**: **{{play K7s rfi-utg}}**. Five players are left to act, and when one of them plays, they often have a better king.
- **HJ**: **{{play K7s rfi-hj}}**, to {{size rfi-hj raise}}. One fewer player behind is enough.
- **Button**: **{{play K7s rfi-btn}}**, and even king-two suited is a **{{play K2s rfi-btn}}**.

You hold **A♦ 4♣** (ace-four offsuit). UTG: **{{play A4o rfi-utg}}**. HJ: **{{play A4o rfi-hj}}**. CO: **{{play A4o rfi-co}}**. Button: **{{play A4o rfi-btn}}**: with only the blinds left, any ace is often the best hand.

## Play it

Open or fold drills the charts one hand at a time.
