---
stage: 2
games: [seat-sb, seat-bb]
prerequisites: [big-blind-defence]
---
## The rule

**From the small blind, raise or fold most hands; from the big blind against a small-blind raise, defend very wide.**

## Why

When it folds to the small blind, only the big blind is left, so the small blind can open a wide range: {{share rfi-sb raise}} of hands in the charts here. But it is out of position for the whole hand, which makes calling (limping) less attractive than a clear raise-or-fold strategy. A raise to **{{size rfi-sb raise}}** wins the blinds whenever the big blind folds and simplifies play after the flop.

The big blind is closing the action in position after the flop. Against a {{size rfi-sb raise}} raise it calls {{tocall bb-vs-sb}} more, making a pot of {{potafter bb-vs-sb}}, so it needs {{price bb-vs-sb}} equity, and it has position to realise it. Because the small blind's range is wide and weak, the big blind defends {{share bb-vs-sb defend}} of its hands, more than against any other seat, and 3-bets {{share bb-vs-sb 3bet}}.

## Worked example

It folds to you in the small blind with **Q♣ 7♣**. The chart: **{{play Q7s rfi-sb}}** to {{size rfi-sb raise}}.

You are in the big blind with **J♦ 7♠** facing a small-blind raise. Against the small blind's range J7o has {{eq J7o rfi-sb raise}}, needs {{price bb-vs-sb}} and has position. The chart: **{{play J7o bb-vs-sb}}**. Against a UTG open the same hand has {{eq J7o rfi-utg raise}}, and the chart says **{{play J7o bb-vs-utg}}**.

## Play it

SB preflop and BB preflop drill every blind decision, blind against blind included. Notice how far each range stretches when only two players are left.
