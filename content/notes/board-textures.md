---
stage: 3
games: [board-sort, btn-vs-bb-flop]
prerequisites: [range-and-nut-advantage]
---
## The rule

**Dry high boards favour the preflop raiser; low connected boards favour the caller.**

## Why

A flop's **texture** is how its cards relate to each other and to the two ranges.

- **High cards** (A, K, Q) hit the raiser's range: it has more big broadway hands, because the caller 3-bet the strongest ones and folded the weakest offsuit ones.
- **Low cards** (2–8) hit the caller's range: the big blind defends lots of suited connectors, small pairs and small suited aces, while the raiser's range is weighted to big cards.
- **Dry** boards (rainbow, unconnected, like K♣ 7♦ 2♠) have few draws. Equities are far apart and change little on the turn.
- **Wet** or **dynamic** boards (two-tone, connected, like J♥ T♥ 8♣) have many draws. Equities run close and the turn changes a lot.
- **Paired** boards (8♠ 8♦ 3♣) reduce how often anyone has hit; ranges stay close to their preflop strength, which favours the raiser.
- **Monotone** boards (three of one suit) make flushes possible immediately and shrink everyone's betting.

Sort flops into a few buckets and you will know your plan before you look at your cards:

| Texture | Example | Who it favours | Raiser's plan |
| --- | --- | --- | --- |
| A-high dry | A♦ 8♣ 3♠ | Raiser | Bet small, very often |
| K/Q-high dry | K♠ 7♥ 2♦ | Raiser | Bet small, often |
| High and connected | K♥ T♦ 9♦ | Close, both have nuts | Mix sizes, check more |
| Middle connected | 9♥ 8♦ 7♣ | Caller | Check a lot; bet big when you do |
| Low | 6♠ 3♥ 2♣ | Close; caller has more sets | Bet small with overpairs and A-high |
| Paired | T♣ T♦ 4♥ | Raiser | Bet small, often |
| Monotone | Q♥ 8♥ 3♥ | Close | Bet small, less often |

## Worked example

Two flops in the same button vs big blind pot:

**K♦ 8♠ 3♥.** The button has all the KQ, KJ, AK and the overpairs. The big blind has some kings and some 8x, but few strong ones. The button bets about two-thirds of its range, mostly small.

**9♥ 8♦ 7♣.** The big blind defends T6s, 65s, 98, 97, 87, 66–99 freely; it holds more two pair and straights than the button. The button checks a lot more, and when it bets it often uses a larger size with its overpairs and strong draws.

## Play it

BTN vs BB flop deals solved flops across every texture. Watch how the solver's betting frequency moves with the board.
