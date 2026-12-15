---
stage: 6
games: [exploit-mode]
prerequisites: [bluff-catching, polarised-and-merged-sizing]
---
## The rule

**At low stakes, players bluff the river too rarely and call small bets too often. So bet for value with more hands, and fold more often to big bets and raises.**

## Why

The solver's strategy is a safe default: nobody can beat it. But it does not win the most from players who make the same mistakes again and again. At low stakes such as NL25 (25p/25c blinds), the **pool** (all the players you meet, taken together) makes a few mistakes so often that you should adjust for them from the start:

| What the pool does | Why | What you do |
| --- | --- | --- |
| Bluffs the river too rarely, especially with big bets and raises | Bluffing feels risky; giving up is easy | Fold more of your medium hands to big river bets; fold most one-pair hands to river raises |
| Calls small bets too often | "It's only a small bet" | Bet small-to-medium with medium hands for value; bluff less when they will call a small bet |
| Folds too often to re-raises before the flop | Plays only hands that hit the flop | Re-raise more, especially when you will act last |
| Bets the flop, then gives up on the turn | One bet and done | Call flop bets when you act last, and bet when they check the turn |
| Rarely check-raises as a bluff | Check-raises are usually strong hands | Fold more medium hands to check-raises |

These are averages. Each player is different, and a good regular may do the opposite. Use HUD statistics (next note) to tell players apart.

The solver's play stays your starting point. Change it on purpose, in the direction of the mistake, and by about as much as the mistake.

## Worked example

On the river the pot is **20bb**. A player you know nothing about bets **20bb** (the size of the pot), and your hand beats only bluffs.

- **Against a perfect player:** you need 33% bluffs to call. A perfect player has them, so you call with your better hands of this kind.
- **Against the low-stakes pool:** a pot-sized river bet is a bluff perhaps half as often, say 17% of the time. Then a call wins 40bb 17% of the time and loses 20bb 83% of the time: 0.17 × 40 − 0.83 × 20 ≈ **−10bb** on average. **Fold** all but your very best hands of this kind.

## Play it

Exploit mode replays solved river spots against a player with a named habit, such as "bluffs rivers half as often as the solve". Your result is worked out against that habit.
