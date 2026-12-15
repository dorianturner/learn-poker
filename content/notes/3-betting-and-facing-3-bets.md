---
stage: 2
games: [3bet-ladder, seat-co]
prerequisites: [opening-ranges-by-position]
---
## The rule

**3-bet with value hands plus bluffs that hold blockers** (A5s, A4s, KJs-type suited broadways). **When you open and face a 3-bet, fold the weak part of your opening range**: continue with the top, by calling hands that play well and 4-betting the best and a few blockers.

## Why

A **3-bet** is the first re-raise before the flop (the blinds count as the first bet, the open as the second). In the charts here it is **3×** the open in position (the button 3-bets a {{size rfi-co raise}} cutoff open to {{size btn-vs-co 3bet}}) and bigger out of position: {{size sb-vs-btn 3bet}} from the small blind and {{size bb-vs-btn 3bet}} from the big blind against a {{size rfi-btn raise}} button open.

A 3-betting range has two parts:

- **Value**: hands that want to get money in, such as QQ+, AK, and against late opens JJ, TT, AQs.
- **Bluffs**: hands that do well when called but mostly win by folds. The best are suited aces like **A5s**: the ace blocks the opener's AA and AK, it can make the nut flush, and the wheel straight adds equity.

When you open and get 3-bet, you face a bigger bet with a range that has not changed. You do not have to defend like the big blind: the price is worse (the cutoff facing the button's 3-bet calls {{tocall co-vs-btn-3bet}} more to make a {{potafter co-vs-btn-3bet}} pot, so it needs {{price co-vs-btn-3bet}} equity, out of position, against a strong range) and most of an opening range is weak against a 3-bet range. The cutoff continues with {{share co-vs-btn-3bet defend}} of its opens against the button's 3-bet and folds the rest.

A **4-bet** (re-raise of a 3-bet) is mostly the very top plus a few blocker bluffs like A5s. A 3-bet range is already strong, so facing a 4-bet it does not fold much: the button, 4-bet by the cutoff, continues with {{share btn-vs-co-4bet defend}} of its 3-bets (calling {{share btn-vs-co-4bet call}}, going all-in {{share btn-vs-co-4bet allin}}).

## Worked example

The cutoff opens to {{size rfi-co raise}}. You are on the button with **A♠ 5♠**.

- If the cutoff folds to a 3-bet you win the pot at once, and holding an ace makes it less likely they have AA or AK to continue.
- Called, A5s still makes nut flushes and wheels.

The chart: **{{play A5s btn-vs-co}}**. Where the chart mixes, split by suit at the table, as the chart page explains.

Reverse it: you open **K♦ T♣** from the cutoff and the button 3-bets to {{size btn-vs-co 3bet}}. KTo is dominated by much of a 3-betting range (AK, KQ, AT) and will be out of position. The chart: **{{play KTo co-vs-btn-3bet}}**. With **J♥ J♣**: **{{play JJ co-vs-btn-3bet}}**. With **A♣ K♣**: **{{play AKs co-vs-btn-3bet}}**.

## Play it

3-bet ladder walks through preflop sequences with sizes: fold, call or raise at each step. The seat games (UTG preflop to BB preflop) drill one seat at a time, and the [6-max charts](/charts) have every 3-bet, 4-bet and shove chart for each seat. Preflop: any seat mixes every spot from every seat.
