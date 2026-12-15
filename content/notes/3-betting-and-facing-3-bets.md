---
stage: 2
games: [3bet-ladder, seat-co]
prerequisites: [opening-ranges-by-position]
---
## The rule

**Re-raise (3-bet) with your best hands, plus a few bluffs that hold useful cards, such as suited aces.** When you raise and someone re-raises you, **fold the weaker part of the hands you raised.** Keep the best: call with hands that play well after the flop, and re-raise again (4-bet) with the very best and a few bluffs.

## Why

A **3-bet** is the first re-raise before the flop. (The big blind counts as the first bet and the first raise as the second, so the re-raise is the third.) In the charts here it is about **3 times** the raise when you will act last after the flop: the button re-raises a {{size rfi-co raise}} cutoff raise to {{size btn-vs-co 3bet}}. It is bigger when you will act first: {{size sb-vs-btn 3bet}} from the small blind and {{size bb-vs-btn 3bet}} from the big blind against a {{size rfi-btn raise}} button raise.

A 3-bet is made of two kinds of hand:

- **Value**: hands that want more money in the pot, such as QQ or better and AK, and against late-seat raises also JJ, TT and AQ suited.
- **Bluffs**: hands that mostly win when the raiser folds but are fine when called. The best are suited small aces like **A5s**. The ace makes it less likely the raiser has aces or ace-king, it can make the best flush, and it can make a straight from ace to five.

When you raised and get 3-bet, you face a bigger bet with the same hands you raised. You don't need to keep playing as many as the big blind does: the call costs more (the cutoff, facing the button's 3-bet, calls {{tocall co-vs-btn-3bet}} more to make a {{potafter co-vs-btn-3bet}} pot, so it needs {{price co-vs-btn-3bet}}), it will act first after the flop, and the re-raiser's hands are strong. The cutoff keeps playing {{share co-vs-btn-3bet defend}} of its raises and folds the rest.

A **4-bet** (re-raise of a 3-bet) is mostly the very best hands plus a few bluffs like A5s. Someone who 3-bet already has a strong hand, so they do not fold much to a 4-bet: the button, 4-bet by the cutoff, keeps playing {{share btn-vs-co-4bet defend}} of its 3-bets (calling {{share btn-vs-co-4bet call}}, going all-in {{share btn-vs-co-4bet allin}}).

## Worked example

The cutoff raises to {{size rfi-co raise}}. You are on the button with **A♠ 5♠**.

- If the cutoff folds to your 3-bet, you win the pot straight away. Holding an ace makes it less likely they have aces or ace-king to carry on with.
- If they call, ace-five suited can still make the best flush or a straight.

The chart: **{{play A5s btn-vs-co}}**. When the chart mixes like this, either choice is fine; the chart page shows a simple way to split.

Now the other side: you raise **K♦ T♣** from the cutoff and the button 3-bets to {{size btn-vs-co 3bet}}. King-ten offsuit is often beaten by the hands that 3-bet (ace-king, king-queen, ace-ten), and you will act first after the flop. The chart: **{{play KTo co-vs-btn-3bet}}**. With **J♥ J♣**: **{{play JJ co-vs-btn-3bet}}**. With **A♣ K♣**: **{{play AKs co-vs-btn-3bet}}**.

## Play it

The 3-bet ladder walks through raises, re-raises and all-ins from every seat. The seat games drill one seat at a time, and the [6-max charts](/charts) show every chart.
