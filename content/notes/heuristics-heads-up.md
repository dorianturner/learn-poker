---
stage: 8
games: [hu-preflop, hu-cbet, hu-defend]
prerequisites: [heads-up-basics]
---
## The rule

**With two players, play almost every hand on the button, keep playing most hands in the big blind, and bet small and often on flops that suit you. Both players hold lots of weak hands, so every hand is worth more than at a six-player table.**

## The heuristics

1. **The button folds very little.** It raises {{share hu-sb-open raise}}, limps {{share hu-sb-open limp}} and folds only {{share hu-sb-open fold}}. You post a blind every hand, so folding costs a lot.
2. **Limping is fine heads-up.** The button keeps position after the flop, so limping hands that play well but dislike a 3-bet costs little. Mix in a few strong hands to trap.
3. **The big blind plays most hands.** Facing a {{size hu-sb-open raise}} raise it needs to win {{price hu-bb-vs-open}} and plays {{share hu-bb-vs-open defend}}: calls {{share hu-bb-vs-open call}}, re-raises {{share hu-bb-vs-open 3bet}}.
4. **Punish limps.** After a limp the big blind raises {{share hu-bb-vs-limp raise}} and checks the rest: a player who limps rarely has a very strong hand.
5. **Facing a re-raise, call or go all-in; skip the small re-raise.** The button calls {{share hu-sb-vs-3bet call}} and shoves {{share hu-sb-vs-3bet allin}}.
6. **Bet small on high, dry flops; check low and middle ones.** As the raiser, the button bets {{bet hu-srp flop_ip 0}} on {{mix hu-srp x a-high-dry 1}} of dry ace-high flops, but checks {{mix hu-srp x low 0}} of low flops and {{mix hu-srp x middle 0}} of middle ones.
7. **Defend against small c-bets with pairs, draws and good high cards.** The big blind folds {{mix hu-srp x-b0 any 0}} against the small bet and {{mix hu-srp x-b1 any 0}} against the big one.
8. **Any pair is a real hand.** Both players hold many weak hands, so second pair and even bottom pair often win at showdown. Top pair is usually a value hand for at least two streets.
9. **Adjust fast.** With only one opponent, their tendencies are all that matters. If they fold too much, raise and bet more; if they never fold, cut the bluffs and value-bet thinner.

## Worked example

You are on the button with **J♦ 4♣**. At a 6-max table this folds; heads-up the solve plays it **{{play J4o hu-sb-open}}**.

Next hand you have **K♦ 5♣**: the solve plays it **{{play K5o hu-sb-open}}**. The big blind calls and the flop is **A♠ 8♦ 3♣**: dry and ace-high. Bet {{bet hu-srp flop_ip 0}} with almost your whole range, this hand included: you have more aces, and the big blind will fold many hands that missed.

## Where they break

These figures assume 100bb and no rake. Shorter stacks push the game towards raise-or-fold and all-in preflop. Against a player who 3-bets a lot, limp less and call or shove more.

## Sources

The figures come from this platform's heads-up charts and solve. The "raise most buttons, defend most big blinds" rule matches heads-up training material from PokerStrategy.com, PokerNews and Upswing Poker.

## Play it

Heads-up preflop, Heads-up c-bet and Heads-up defend drill these spots.
