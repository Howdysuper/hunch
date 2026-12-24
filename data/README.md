# Vacuum repair counts

`vacuum-repairs.csv` counts what was wrong with 3,165 vacuum cleaners that people brought to community repair events.

- **Source:** [DustUp](https://github.com/openrepair/data/tree/master/quests/vacuums), Open Repair Alliance, 2022. Volunteers read each repair note and picked the kind of fault.
- **License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). We changed the data: we counted the records and dropped everything else. The counts here have the same license.
- **Count again:** `node scripts/count-repairs.mjs`

## How a count becomes marks

One mark is about 50 repairs, and every part gets at least one. `src/cases/vacuum.ts` uses the marks, and a test checks them against this file.

| Part in the case | Kind of fault in the data | Repairs | Marks |
| ---------------- | ------------------------- | ------: | ----: |
| Cord             | Cable/cord                |     568 |    11 |
| Switch           | Button/switch             |     240 |     5 |
| Circuit board    | Internal damage           |     309 |     6 |
| Motor            | Motor                     |     393 |     8 |
| Filter           | Filter                    |     123 |     2 |
| Dust bag         | Dustbag/canister          |      39 |     1 |
| Hose             | Hose/tube/pipe + Blockage |     367 |     7 |
| Brush head       | Brush                     |      41 |     1 |

## What we had to choose

- **Blockages count with the hose.** The records do not always say where the clog was. It can also be in the filter or the brush head.
- **"Internal damage" is wider than a circuit board.** It also covers loose wires and bad contacts inside.
- **We left out 1,085 repairs.** 454 did not say enough. 361 were battery or power supply faults, and the vacuum in the case has a cord. The other 270 were cracked cases, wheels, overheating, leaks and other faults that are not a part in this case.
- **These are vacuums that someone carried to a repair event.** People who clear a clog at home never show up here, so blockages are probably more common than this.
