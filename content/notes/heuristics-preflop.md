---
stage: 2
games: [open-or-fold, defend-or-fold, 3bet-ladder]
prerequisites: [opening-ranges-by-position, big-blind-defence, 3-betting-and-facing-3-bets]
---
## The rule

**You can't memorise every chart, so learn their shape.** Play more hands the closer you sit to the button. When someone has raised, re-raise or fold more often than you call. Re-raise bigger when you will act first after the flop. And when you raised a lot of hands and get re-raised, fold most of them.

## The heuristics

1. **Raise more hands the closer you sit to the button.** In these charts UTG raises {{share rfi-utg raise}} of hands and the button {{share rfi-btn raise}}. Each seat towards the button adds about 5 hands in every 100, then the button jumps by much more: it is the only seat sure to act last after the flop.
2. **When everyone before you folds, raise or fold.** At a six-player table no seat just calls the big blind (limps), not even the small blind, which raises {{share rfi-sb raise}}. Limping is for heads-up play.
3. **High cards beat connected cards.** With 100bb stacks and no rake, the cutoff raises king-nine offsuit (K9o: {{play K9o rfi-co}}) but folds seven-six suited (76s: {{play 76s rfi-co}}). High cards make top pairs with good kickers; small connected hands need deeper stacks to win big pots.
4. **Facing a raise, re-raise or fold, unless you are on the button or in the big blind.** The seats in between never just call in these charts: a call invites the blinds to re-raise, and you will act first after the flop. The button calls a little ({{share btn-vs-co call}} of hands against the cutoff) because it will act last.
5. **Re-raise more against later seats.** The button re-raises {{share btn-vs-utg 3bet}} of hands against UTG and {{share btn-vs-co 3bet}} against the cutoff. A player who raises more hands has weaker hands on average, so more of yours beat them.
6. **Re-raise bigger when you will act first.** The small blind re-raises the button to {{size sb-vs-btn 3bet}}; the button re-raises the cutoff to {{size btn-vs-co 3bet}}. Acting first is a disadvantage, so you want to win the pot now, or have less money left to play for.
7. **Bluff-re-raise with suited aces.** Ace-five suited (A5s) makes it less likely the raiser has aces or ace-king, and it can make the best flush when called. Against UTG the button plays it **{{play A5s btn-vs-utg}}**.
8. **The big blind plays by price first, then position.** It already has 1bb in. Against a {{size rfi-utg raise}} UTG raise it needs to win {{price bb-vs-utg}} and plays {{share bb-vs-utg defend}} of hands; against a {{size rfi-btn raise}} button raise it needs {{price bb-vs-btn}} and plays {{share bb-vs-btn defend}}. A smaller raise means more hands to play, even from an earlier seat.
9. **When you raised many hands and get re-raised, fold most of them.** The button raises {{share rfi-btn raise}} of hands and folds {{share btn-vs-bb-3bet fold}} of those to a big-blind re-raise. The cutoff, which raised fewer and stronger hands, folds {{share co-vs-btn-3bet fold}} of its own to the button's re-raise.
10. **Mixed hands are close calls.** When the chart plays a hand two ways, neither loses much. Pick one and save your memory for the hands that are clear raises or clear folds.

## Worked example

You are in the cutoff with **K♠ 9♥** and everyone before you folds. The cutoff raises {{share rfi-co raise}} of hands: offsuit kings down to king-nine make it (king-eight offsuit is a **{{play K8o rfi-co}}**). **Raise.** The button re-raises. King-nine is near the bottom of the hands you raised, so it is one of the first to go: **{{play K9o co-vs-btn-3bet}}**.

## Where they break

These charts assume 100bb stacks, no rake, and opponents playing the same charts. With rake, fold more small pairs and small connected hands from early seats. Against players who never re-raise, raise more hands; against players who re-raise a lot, raise fewer and re-raise them back more.

## Sources

The numbers come from this platform's 6-max charts (Leakproof, 100bb, no rake). The re-raise sizing rule (about 3 times the raise when you act last, about 4 times when you act first) and "re-raise or fold outside the blinds" are common advice from training sites such as Upswing Poker and VIP Grinders.

## Play it

Open or fold, Defend or fold and the 3-bet ladder drill these rules.
