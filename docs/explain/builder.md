# src/builder: from a drawing to a case

You only say what feeds each part. These files turn that into a case the engine can solve.

| File            | What it does                                              |
| --------------- | --------------------------------------------------------- |
| `buildCase.ts`  | Works out what every check would tell you.                |
| `validate.ts`   | Finds mistakes, and says which box caused each one.       |
| `quickChain.ts` | Reads a typed line such as `Outlet > Cord > Bulb`.        |
| `draft.ts`      | Holds a half-finished drawing while you type.             |
| `parse.ts`      | Checks data that came from someone else before we use it. |
| `share.ts`      | Packs a case into a link, QR code or file.                |

## The one rule

**A check on a part reads bad if that part, or anything feeding it, is broken.**

`upstream` follows this rule. It starts at a part, switches on that part's bit, steps to whatever feeds it, and repeats until it reaches the source. The result is the check's `failMask`.

For the coffee maker, checking the clock light follows clock light, cord, outlet. So a glowing clock clears the outlet and the cord in one minute, even though the clock is not a suspect. Nobody typed that answer in.

If the walk reaches a part it has already visited, the drawing feeds itself. `LoopError` names that part.

## Files from other people

A shared case could be damaged, or written by someone trying to break the app. `parse.ts` copies only the fields it knows, checks every type and size, and removes odd characters. React then shows names as plain text, so a name can never run as code. The tests feed it 500 damaged files.

**Try this:** draw your own bike or lamp in the app. Predict the best first move before you press the button.
