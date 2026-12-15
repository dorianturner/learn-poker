---
stage: 2
games: [defend-or-fold, seat-bb]
prerequisites: [pot-odds-and-equity, opening-ranges-by-position]
---
## The rule

**Defend the big blind wide, because of the price.** Against a {{size rfi-btn raise}} button open you need only {{price bb-vs-btn}} equity to call, so most hands with any playability continue.

## Why

You have already paid 1bb. Facing a {{size rfi-btn raise}} button open with the small blind folded, the pot is **{{pot bb-vs-btn}}** and you must call **{{tocall bb-vs-btn}}** more.

Required equity = {{tocall bb-vs-btn}} ÷ {{potafter bb-vs-btn}} = **{{price bb-vs-btn}}**.

Most hands have that against a wide button range: even 7♣2♦ has {{eq 72o rfi-btn raise}}. But you are out of position, so you will not realise all of that equity; you will fold some hands that would have won. Hands that realise poorly (weak offsuit hands) drop out first; suited and connected hands, which make strong draws and disguised hands, stay in. The chart's play with 7♣2♦: **{{play 72o bb-vs-btn}}**.

How wide you defend depends on the opener's range and on the price. Early seats open smaller ({{size rfi-utg raise}} from UTG), which makes the call cheaper ({{price bb-vs-utg}} needed), so the big blind still defends a lot against them:

| Opener | Open | BB defends (call + 3-bet) | of which 3-bets |
| --- | --- | --- | --- |
| UTG | {{size rfi-utg raise}} | {{share bb-vs-utg defend}} | {{share bb-vs-utg 3bet}} |
| HJ | {{size rfi-hj raise}} | {{share bb-vs-hj defend}} | {{share bb-vs-hj 3bet}} |
| CO | {{size rfi-co raise}} | {{share bb-vs-co defend}} | {{share bb-vs-co 3bet}} |
| BTN | {{size rfi-btn raise}} | {{share bb-vs-btn defend}} | {{share bb-vs-btn 3bet}} |
| SB | {{size rfi-sb raise}} | {{share bb-vs-sb defend}} | {{share bb-vs-sb 3bet}} |

Mix in 3-bets with your strongest hands and some hands that block the opener's continuing range.

## Worked example

The button opens to {{size rfi-btn raise}} and the small blind folds. You hold **J♦ 6♦** in the big blind.

- Price: call {{tocall bb-vs-btn}} to make a {{potafter bb-vs-btn}} pot, so {{price bb-vs-btn}} needed.
- Equity: J6s has {{eq J6s rfi-btn raise}} against the button's {{share rfi-btn raise}} opening range.
- Realisation: suited, so it makes flushes and some straights; realisation is decent.

The chart: **{{play J6s bb-vs-btn}}**.

Now hold **K♠ 6♣**. Against the button it has {{eq K6o rfi-btn raise}} and the chart says **{{play K6o bb-vs-btn}}**. Against a UTG open it has only {{eq K6o rfi-utg raise}}: UTG's range is full of better kings, and an offsuit hand makes few draws, so the chart says **{{play K6o bb-vs-utg}}**.

## Play it

Defend or fold puts you in the big blind facing opens from each seat. Fold, call or 3-bet. BB preflop adds the 4-bets you face after 3-betting, and the [BB chart](/charts/bb) shows the full defending range against every seat.
