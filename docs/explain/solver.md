# How the solver works

File: `src/engine/solver.ts`. This is the page to know best. It explains the whole engine with one move worked by hand.

## The question

The solver answers one question: **"With these suspects left, how many more minutes will this take on average, if I play perfectly?"** That number is called the **value** of the suspect list. In the code it is `V(S)`.

## A list of suspects is one number

Each part has a switch. On means suspected, off means cleared. Part 0 is worth 1, part 1 is worth 2, part 2 is worth 4, and so on. Add up the switches that are on, and the whole list is one number. The robot has seven parts, so "everyone is a suspect" is 1 + 2 + 4 + 8 + 16 + 32 + 64 = 127.

A check splits the list into two:

- `S & t.failMask` keeps the suspects that would make the check read **bad**.
- `S & ~t.failMask` keeps the suspects that would leave it reading **good**.

You can flip these switches yourself on the "How it works" screen.

## What a move costs

**A check** costs its own minutes, plus the average of what comes next:

> minutes + (chance of bad × value of the bad list) + (chance of good × value of the good list)

**A repair** costs its own minutes, plus what is left if that part was not the problem:

> minutes + (chance it was not that part × value of the other suspects)

The value of a list is the cost of its cheapest move. To know that, you need the values of shorter lists. So `V` calls itself on shorter and shorter lists until one suspect is left. Then the only move is to replace it.

## The robot's first move, by hand

The tally marks (weights) and repair minutes for the robot:

| Part          | Weight | Repair |
| ------------- | -----: | -----: |
| Battery       |      6 |      3 |
| Main switch   |      1 |     10 |
| Power wire    |      2 |     12 |
| Control hub   |      1 |     25 |
| Motor cable   |      4 |      5 |
| Motor         |      1 |     15 |
| Wheel coupler |      3 |      8 |
| **Total**     | **18** |        |

Look at the check **"Is the hub light on?"** It takes 1 minute.

1. **If the light is off**, the fault is in the battery, switch, wire or hub. Their weights are 6 + 1 + 2 + 1 = **10**. The solver says this list has a value of **11** minutes.
2. **If the light is on**, the fault is in the cable, motor or coupler. Their weights are 4 + 1 + 3 = **8**. This list has a value of **9** minutes.
3. The chance of "off" is 10 out of 18. The chance of "on" is 8 out of 18.
4. Cost = 1 + (10 × 11 + 8 × 9) ÷ 18 = 1 + 182 ÷ 18 = 1 + 10.11 = **11.11 minutes**.

Do the same for the other moves and compare:

| First move                        |      Cost | Minutes lost |
| --------------------------------- | --------: | -----------: |
| Is the hub light on?              | **11.11** |            0 |
| Does the motor shaft spin?        |     11.50 |         0.39 |
| Is the battery strong enough?     |     12.11 |         1.00 |
| Replace the battery               |     12.11 |         1.00 |
| Does power reach the control hub? |     12.67 |         1.56 |
| Replace the motor                 |     24.89 |        13.78 |

The hub light is cheapest, so it is the best move, and 11.11 is the value of the whole case. **Minutes lost** is your move's cost minus the best move's cost. That is the whole grading system.

Notice that "Does power reach the control hub?" splits the weights exactly in half (9 and 9), and it still loses. It takes 3 minutes, and the hub light takes 1. **An even split is not always the best check.**

### Where did the 9 come from?

The same rule, one step smaller. With the cable (4), motor (1) and coupler (3) left, "Does the motor shaft spin?" takes 1 minute:

- Shaft still: cable or motor, weight 5. Replace the cable first: 5 + (1 ÷ 5 × 15) = **8** minutes.
- Shaft spins: only the coupler is left, weight 3. Replace it: **8** minutes.
- 1 + (5 × 8 + 3 × 8) ÷ 8 = 1 + 8 = **9**.

## Why it is fast enough

The same short list comes up again and again. `memo` saves each answer the first time, so no list is solved twice. Solving small lists once and reusing them is called **dynamic programming**.

Each extra part doubles the number of lists. We measured this on the PC we built it on, with 40 random cases of each size:

| Parts | Most lists | Average | Slowest |
| ----: | ---------: | ------: | ------: |
|     7 |        127 |  0.9 ms |  2.2 ms |
|    10 |      1,023 |  7.8 ms | 15.2 ms |
|    12 |      4,095 | 38.7 ms | 67.7 ms |

That is why the builder stops at 12 parts. Measure again on the competition laptop.

## How we know it is right

A second program (`bruteForce` in `tests/unit/helpers.ts`) tries every sequence of moves without saving any answers. It is slow but simple. On 300 random cases with five parts, both programs agree every time. Run `npm test` to see it.

## What it assumes

One broken part, checks that never lie, and repairs that always work. If any of those is false, "the best plan" is not the best any more.

It also does not know the answer. It is the fastest **on average**, so a lucky guess can finish sooner in one round.
