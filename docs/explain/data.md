# src/data: what is saved, and where

Everything stays in this browser, on this device. There is no account and no server.

| File            | What it does                                                  |
| --------------- | ------------------------------------------------------------- |
| `db.ts`         | Saves cases, rounds, classes and results. Deletes everything. |
| `classCodes.ts` | Makes and checks class links and student results.             |
| `csv.ts`        | Turns results into a file a spreadsheet can open.             |

## How a class works with no server

1. The teacher makes a class. The app picks a five-letter code.
2. The case and code are packed into a link. Students open it or scan it.
3. A student types a nickname and plays.
4. The result is packed into a QR code, link or file, and the teacher adds it.

A result holds a nickname, a score, minutes and four habit totals. Nothing else. Each result has a random id, so adding the same one twice counts once.

## What the checkup saves

A player number, twelve first moves, the minutes each one cost, and how many cases were played between the two halves. No name. It goes into its own table, added in version 2 of the database, so nothing saved before it was lost. "Save as a spreadsheet" makes a file for a class or a study.

## Two dangers we handle

- **Bad data.** `parseResult` checks every field and range before saving.
- **Spreadsheet formulas.** A nickname such as `=1+1` could run as a formula in a spreadsheet. `cleanNickname` removes the signs that would allow it, and `csv.ts` guards against it as well.

**A limit to be honest about:** there is no login, so a student could edit their own result file. Class mode is for finding what to teach next, not for giving grades.
