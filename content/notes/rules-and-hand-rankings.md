---
stage: 1
games: [hand-ranking-duel]
prerequisites: []
---
## The rule

Your hand is the **best five cards from seven**: your two hole cards plus the five on the board. Hands rank in a fixed order, and when two hands share a rank, **kickers break the tie**.

## Why

No-Limit Hold'em deals each player two private cards, then five shared cards in three steps: the **flop** (three cards), the **turn** (one) and the **river** (one). There is a betting round before the flop and after each step. At showdown, each player makes the best five-card hand from any mix of their two cards and the five on the board, and may use both, one or neither of their own cards.

The ranks, strongest first:

| Rank | Example | Combos in a deck |
| --- | --- | --- |
| Straight flush | 9♠ 8♠ 7♠ 6♠ 5♠ | 40 |
| Four of a kind | Q Q Q Q 7 | 624 |
| Full house | J J J 4 4 | 3,744 |
| Flush | A♥ J♥ 8♥ 4♥ 2♥ | 5,108 |
| Straight | 8 7 6 5 4 | 10,200 |
| Three of a kind | 7 7 7 K 2 | 54,912 |
| Two pair | A A 9 9 3 | 123,552 |
| One pair | K K 8 6 2 | 1,098,240 |
| High card | A Q 9 6 3 | 1,302,540 |

The order follows rarity: the rarer a hand, the higher it ranks. Aces play high or low: A-2-3-4-5 is the lowest straight and 10-J-Q-K-A the highest. Suits never break ties.

Ties are broken card by card. Two pair compares the top pair, then the second pair, then the fifth card. One pair compares the pair, then up to three kickers. A flush compares its highest card, then the next, down all five. If the best five cards are identical, the pot is **split**.

## Worked example

The board is **K♠ K♦ 9♣ 5♥ 2♠**. You hold **A♣ Q♦**; your opponent holds **Q♣ J♠**.

- You: K K A Q 9, a pair of kings with ace, queen, nine kickers.
- Opponent: K K Q J 9, a pair of kings with queen, jack, nine.

Both have the board's pair of kings, so compare kickers: your ace beats their queen. You win.

Change the board to **K♠ K♦ A♥ Q♥ J♣**. Now both players' best five cards are K K A Q J straight off the board (your A♣ Q♦ add nothing better). The pot is split.

## Play it

Hand ranking duel shows two holdings on one board. Pick the winner, or Split, before the clock runs out.
