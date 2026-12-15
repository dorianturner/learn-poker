---
stage: 3
games: [btn-vs-bb-flop]
prerequisites: [range-and-nut-advantage]
---
## The rule

**Dry boards with high cards favour the player who raised before the flop. Low, connected boards favour the caller.**

## Why

A flop's **texture** is what its three cards look like together, and which player's hands they help.

- **High cards** (ace, king, queen) help the raiser. The raiser has more hands made of two high cards, because the caller would have re-raised the best of them and folded the weakest.
- **Low cards** (2 to 8) help the caller. The big blind plays lots of suited connected hands (like 7-6 suited), small pairs and small suited aces, while the raiser's hands lean towards high cards.
- **Dry** boards (different suits, cards far apart, like K♣ 7♦ 2♠) give few draws. Whoever is ahead usually stays ahead on the turn.
- **Wet** or **dynamic** boards (two of a suit, cards close together, like J♥ T♥ 8♣) give lots of draws. The hands run close, and the turn changes a lot.
- **Paired** boards (8♠ 8♦ 3♣) rarely help anyone, so both players' hands stay about as strong as before the flop, which suits the raiser.
- **Monotone** boards (three of one suit) make a flush possible already, and everyone bets less.

Sort flops into a few kinds and you know your plan before you look at your cards. The last column is how often the solve checks as a raiser in position (UTG, HJ, CO or button against the big blind):

| Kind of flop | Example | Who it suits | Raiser's plan | Solve checks |
| --- | --- | --- | --- | --- |
| Ace-high, dry | A♦ 8♣ 3♠ | Raiser | Bet most, often big | {{mix ip-srp x a-high-dry 0}} |
| King- to jack-high, dry | K♠ 7♥ 2♦ | Raiser | Bet most, mostly small | {{mix ip-srp x high-dry 0}} |
| High and connected | K♥ T♦ 9♦ | Close: both have strong hands | Check more; bet big when you bet | {{mix ip-srp x high-wet 0}} |
| Middle, connected | 9♥ 8♦ 7♣ | Caller | Check a lot; bet big when you do | {{mix ip-srp x middle 0}} |
| Low | 6♠ 3♥ 2♣ | Close: caller has more three of a kinds | Check most; bet big with high pairs and draws | {{mix ip-srp x low 0}} |
| Paired | T♣ T♦ 4♥ | Raiser | Bet small, very often | {{mix ip-srp x paired 0}} |
| Monotone | Q♥ 8♥ 3♥ | Close | Check most; bet small when you bet | {{mix ip-srp x monotone 0}} |

## Worked example

Two flops in the same pot, button against big blind:

**K♦ 8♠ 3♥.** The button has all the king-queens, king-jacks and ace-kings and the high pairs. The big blind has some kings and some eights, but few strong ones. The button bets more than half its hands, using both sizes.

**9♥ 8♦ 7♣.** The big blind plays hands like T-6 suited, 6-5 suited, 9-8, 9-7 and 8-7, and pairs from sixes to nines, so it holds more two pairs and straights than the button. The button checks much more, and when it bets it usually bets big, with its high pairs and strong draws.

## Play it

C-bet or check deals solved flops of every kind. Watch how often the solve bets change with the board.
