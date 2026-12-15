---
stage: 2
games: [seat-sb, seat-bb]
prerequisites: [big-blind-defence]
---
## The rule

**From the small blind, raise or fold. From the big blind against a small-blind raise, play lots of hands.**

## Why

When everyone folds to the small blind, only the big blind is left to beat, so the small blind can raise many hands: {{share rfi-sb raise}} in these charts. But it will act first for the rest of the hand, which makes just calling (limping) a poor option. A raise to **{{size rfi-sb raise}}** wins the blinds whenever the big blind folds and keeps the rest of the hand simple.

The big blind will act last after the flop. Against a {{size rfi-sb raise}} raise it calls {{tocall bb-vs-sb}} more to make a {{potafter bb-vs-sb}} pot, so it needs to win {{price bb-vs-sb}} of the time, and acting last helps it get there. Because the small blind raises so many weak hands, the big blind plays {{share bb-vs-sb defend}} of its hands, more than against any other seat, and re-raises {{share bb-vs-sb 3bet}}.

## Worked example

It folds to you in the small blind with **Q♣ 7♣**. The chart: **{{play Q7s rfi-sb}}** to {{size rfi-sb raise}}.

You are in the big blind with **J♦ 7♠** and the small blind raises. Jack-seven offsuit wins {{eq J7o rfi-sb raise}} against the small blind's hands, needs {{price bb-vs-sb}}, and you will act last. The chart: **{{play J7o bb-vs-sb}}**. Against a UTG raise the same hand wins only {{eq J7o rfi-utg raise}}, and the chart says **{{play J7o bb-vs-utg}}**.

## Play it

The SB and BB seat games drill every blind decision, blind against blind included. Notice how many more hands each side plays when only two players are left.
