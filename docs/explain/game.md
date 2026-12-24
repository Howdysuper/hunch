# src/game: the rules of a round

| File         | What it does                                                               |
| ------------ | -------------------------------------------------------------------------- |
| `rng.ts`     | Picks the hidden fault from the round number.                              |
| `round.ts`   | Works out the situation after any number of moves.                         |
| `review.ts`  | Replays a finished round and grades every move.                            |
| `explain.ts` | Turns a grade into a sentence that names the parts and minutes.            |
| `habits.ts`  | The four habits, and which one cost you the most in the last 20 moves.     |
| `sources.ts` | Starts a ready case or lesson, and picks what comes next.                  |
| `guide.ts`   | Says why a check cleared a part, and leads a new player through one round. |
| `words.ts`   | Small helpers, such as "1 suspect" and "2 suspects".                       |

## Can the app cheat?

No. `chooseFault` runs before your first move, and it depends only on the round number. Round 1008 of the robot always hides the fault in the motor cable. A judge can write the number down and play it again.

A part with weight 6 is picked six times as often as a part with weight 1. Think of a raffle: each tally mark is one ticket.

## A round is only a list of moves

A round stores the case, the fault and the moves. It does not store the suspects. `momentOf` starts from the beginning and applies the moves again. That is why the review can jump to any moment and always be right.

## Where the guide gets its words

Nothing in `guide.ts` is written for one case. `reason` compares the suspects before and after the last move. The parts that are missing afterward were cleared. A good reading means that everything up to that point works. A bad reading means that the trouble is there, or before it.

The pin in the round with help is `makeSolver(r.c).best(S)`: the same function that grades you. So if you ignore the pin, the next pin is still right. A test plays 320 random games and checks that these sentences never clear the broken part.

**Try this:** in `guide.ts`, change `GUIDED_ROUND` to 1001. Where is the fault now, and why is that a worse first lesson?

**Try this:** in `habits.ts`, change `RECENT_MOVES` to 5. What would feel different to a player?
