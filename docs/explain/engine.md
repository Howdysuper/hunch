# src/engine: the math

No screens and no saved data here, only numbers in and numbers out. That makes it easy to test.

| File         | What it does                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------- |
| `types.ts`   | The words used everywhere: `Part`, `Test`, `Case`, `Action`, `Grade`, `Habit`, `Move`.        |
| `solver.ts`  | Works out perfect play. It has its own page: [solver.md](solver.md).                          |
| `grade.ts`   | Grades one move, applies one move, and works out the score.                                   |
| `info.ts`    | Measures how much a check tells you, in bits. Used for reasons in the review, not for grades. |
| `compare.ts` | Works out the time if you just check everything in order. The gap shows how good a case is.   |

## Grades

`gradeMove` finds the minutes lost, then compares them with the value of the list.

- **Best:** nothing lost. A tie for best also counts.
- **Good:** under 5% of the value.
- **Slip:** under 25%.
- **Miss:** 25% or more.
- **Wasted:** the check could only read one way, or the part was already cleared.

## The score

`decisionScore` is 100 × value ÷ (value + minutes lost). In the example game the value is 11.11 and the player lost 17.38 minutes: 100 × 11.11 ÷ 28.49 = 39.

Luck is not in that formula. If you replace the right part by guessing, you still lose minutes.

**Try this:** change the hub light's minutes from 1 to 4 in `src/cases/robot.ts` and run `npm test`. Read which tests fail, explain why, then change it back.
