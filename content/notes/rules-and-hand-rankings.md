---
stage: 1
games: [hand-ranking-duel]
prerequisites: [poker-words]
---
## The rule

Your hand is the **best five cards you can make from seven**: your two cards plus the five on the table. Hands rank in a fixed order. When two hands are the same kind, the **kicker** (the next-highest card) decides.

## Why

In No-Limit Hold'em each player gets two private cards. Then five shared cards are dealt face up in three steps: the **flop** (three cards), the **turn** (one) and the **river** (one). There is a round of betting before the flop and after each step.

If more than one player is left at the end, everyone shows their cards: the **showdown**. Each player makes the best five-card hand they can from their two cards and the five on the table. You can use both your cards, one of them, or neither.

The hands, strongest first:

| Hand | Example | How many ways to make it |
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

The rarer a hand, the higher it ranks. An ace can be high or low: A-2-3-4-5 is the lowest straight and 10-J-Q-K-A the highest. Suits never break a tie.

To break a tie, compare card by card. Two pair: the top pair first, then the second pair, then the last card. One pair: the pair, then each of the other three cards in turn. A flush: the highest card, then the next, down all five. If the best five cards are exactly the same, the players **split** the pot.

## Worked example

The board is **K♠ K♦ 9♣ 5♥ 2♠**. You hold **A♣ Q♦**; your opponent holds **Q♣ J♠**.

- Your best five: K K A Q 9. A pair of kings (from the board) with ace, queen and nine.
- Theirs: K K Q J 9. The same pair of kings with queen, jack and nine.

You both have the board's kings, so look at the next card: your ace beats their queen. You win.

Now change the board to **K♠ K♦ A♥ Q♥ J♣**. Both players' best five cards are K K A Q J, all from the board; neither hand improves on it. The pot is split.

## Play it

Hand ranking duel shows two hands on one board. Pick the winner, or Split.
