---
stage: 2
games: [defend-or-fold, seat-bb]
prerequisites: [pot-odds-and-equity, opening-ranges-by-position]
---
## The rule

**In the big blind, play lots of hands against a raise, because the call is cheap.** Against a {{size rfi-btn raise}} raise from the button you only need to win {{price bb-vs-btn}} of the time, so most hands that can make something keep playing.

## Why

You have already put 1bb in. When the button raises to {{size rfi-btn raise}} and the small blind folds, the pot is **{{pot bb-vs-btn}}** and it costs you **{{tocall bb-vs-btn}}** more to call.

Needed equity = {{tocall bb-vs-btn}} ÷ {{potafter bb-vs-btn}} = **{{price bb-vs-btn}}**.

Almost every hand wins that often against the many hands a button raises: even 7♣ 2♦, the worst hand in poker, wins {{eq 72o rfi-btn raise}}. The catch is that you act first after the flop, so you will often be bet off a hand that would have won. Hands that are hard to play from there, mostly weak offsuit ones, fold first. Suited and connected hands stay in: they make flushes, straights and hands your opponent does not see coming. The chart's play with 7♣ 2♦: **{{play 72o bb-vs-btn}}**.

How many hands you play depends on who raised and how much it costs. Players in early seats raise smaller ({{size rfi-utg raise}} from UTG), which makes calling cheaper (you need only {{price bb-vs-utg}}), so the big blind still plays a lot against them:

| Raiser | Raise | BB plays (call + 3-bet) | of which 3-bets |
| --- | --- | --- | --- |
| UTG | {{size rfi-utg raise}} | {{share bb-vs-utg defend}} | {{share bb-vs-utg 3bet}} |
| HJ | {{size rfi-hj raise}} | {{share bb-vs-hj defend}} | {{share bb-vs-hj 3bet}} |
| CO | {{size rfi-co raise}} | {{share bb-vs-co defend}} | {{share bb-vs-co 3bet}} |
| BTN | {{size rfi-btn raise}} | {{share bb-vs-btn defend}} | {{share bb-vs-btn 3bet}} |
| SB | {{size rfi-sb raise}} | {{share bb-vs-sb defend}} | {{share bb-vs-sb 3bet}} |

Re-raise (3-bet) with your strongest hands, plus some hands that hold cards the raiser needs, such as an ace.

## Worked example

The button raises to {{size rfi-btn raise}} and the small blind folds. You hold **J♦ 6♦** in the big blind.

- **Price:** call {{tocall bb-vs-btn}} to make the pot {{potafter bb-vs-btn}}, so you need {{price bb-vs-btn}}.
- **Equity:** jack-six suited wins {{eq J6s rfi-btn raise}} against the button's {{share rfi-btn raise}} of hands.
- **Playability:** suited, so it can make flushes and some straights.

The chart: **{{play J6s bb-vs-btn}}**.

Now hold **K♠ 6♣**. Against the button it wins {{eq K6o rfi-btn raise}} and the chart says **{{play K6o bb-vs-btn}}**. Against a UTG raise it wins only {{eq K6o rfi-utg raise}}: UTG holds many better kings, and an offsuit hand rarely makes a draw. The chart says **{{play K6o bb-vs-utg}}**.

## Play it

Defend or fold puts you in the big blind facing raises from every seat: fold, call or 3-bet. The [BB chart](/charts/bb) shows the full range against every seat.
