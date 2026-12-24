# src/game: the rules of a round

| File         | What it does                                                                         |
| ------------ | ------------------------------------------------------------------------------------ |
| `rng.ts`     | Picks the hidden fault from the round number.                                        |
| `round.ts`   | Works out the situation after any number of moves.                                   |
| `review.ts`  | Replays a finished round and grades every move.                                      |
| `explain.ts` | Turns a grade into a sentence that names the parts and minutes.                      |
| `habits.ts`  | The four habits, and which one cost you the most in the last 20 moves.               |
| `sources.ts` | Starts a ready case or lesson, and picks what comes next.                            |
| `meaning.ts` | Says why a check cleared a part.                                                     |
| `coach.ts`   | Puts one move next to the best move: what each could leave, and the average minutes. |
| `demo.ts`    | Writes what Wren thinks while she finds a fault in "Show me how".                    |
| `checkup.ts` | Grades one first move, and adds up the two halves of the checkup.                    |
| `call.ts`    | Makes the questions for "Call it", and says why a part was wrong.                    |
| `words.ts`   | Small helpers, such as "1 suspect" and "2 suspects".                                 |

## Can the app cheat?

No. `chooseFault` runs before your first move, and it depends only on the round number. Round 1008 of the robot always hides the fault in the motor cable. A judge can write the number down and play it again.

A part with weight 6 is picked six times as often as a part with weight 1. Think of a raffle: each tally mark is one ticket.

## A round is only a list of moves

A round stores the case, the fault and the moves. It does not store the suspects. `momentOf` starts from the beginning and applies the moves again. That is why the review can jump to any moment and always be right.

## Where the words get their facts

Nothing in `meaning.ts` is written for one case. `proof` compares the suspects before and after the last move. The parts that are missing afterward were cleared. A good reading means that everything up to that point works. A bad reading means that the trouble is there, or before it. A test plays 320 random games and checks that these sentences never clear the broken part.

## How the coach compares two moves

After every move, `coach` asks the solver two questions about the suspects you had **before** it: what is the average time if you make your move first, and what is it if you make the best one first? The difference is the minutes you lost. The review uses the same grades, so the two can never disagree.

The bars show every way a move can turn out. For a check: the marks of the suspects it would read bad for, divided by all the marks left, is the chance that it reads bad. For a repair: the marks of that part, divided by all the marks left, is the chance that it works.

Work one out. Seven suspects have 18 marks. The battery has 6. So replacing it has a 6 in 18 chance, 33%, and a 67% chance of leaving 6 suspects. "Is the hub light on?" leaves 3 or 4, and costs 1 minute, not 3.

## One question that works on any machine

"Call it" gives a reason for each part you got wrong. There is one question behind all of them: **if this part were broken, what would the check read?** If that is what it read, the part is still a suspect. If not, it is cleared. In the code, that is one bit of `failMask`. `missed` in `call.ts` looks it up and writes the sentence.

Try it on the robot. "Is the hub light on?" reads good. If the battery were broken, the light would be off. It is on, so the battery is cleared. If the motor were broken, the light would still be on. So the motor is still a suspect.

## How Wren thinks

`planDemo` plays the round with the solver's best moves and writes thoughts around each one. The names, marks, chances and minutes come from the machine. Only the words between them are fixed. So she can solve any machine, even one you built a minute ago, and "Watch Wren fix this one" in the review costs no extra code.

Before the first check she looks at the part with the most marks and wants to replace it. That is on purpose: it is the most common mistake, and she says out loud why she does not make it. A test plays 240 rounds on all eight machines and checks every chance and every count she says against the solver.

**Try this:** in `demo.ts`, change `DEMO_ROUND` to 1001. Which moves change? Did you have to rewrite any of her lines?

**Try this:** in `habits.ts`, change `RECENT_MOVES` to 5. What would feel different to a player?
