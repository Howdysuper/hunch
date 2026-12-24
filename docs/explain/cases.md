# src/cases: the eight cases and four lessons

One file per case. Each is only a drawing: parts, what feeds them, how often they fail, and minutes. No file contains an answer.

| Case       | The best plan | In order | Saved | What it teaches                                  |
| ---------- | ------------: | -------: | ----: | ------------------------------------------------ |
| Flashlight |          6.82 |     7.64 |   11% | How to play, with three parts                    |
| Lights     |          6.00 |     7.38 |   19% | Splitting in half beats going one by one         |
| Coffee     |         16.36 |    18.43 |   11% | Use a clue from a part that still works          |
| Laptop     |         10.31 |    15.38 |   33% | Is it just you, or everyone?                     |
| Robot      |         11.11 |    15.44 |   28% | Weigh what a check tells you against its time    |
| 3D printer |          9.76 |    15.24 |   36% | Sometimes the common cause is worth fixing first |
| Program    |          8.95 |     9.95 |   10% | The same method finds bugs in code               |
| Greenhouse |         15.95 |    24.29 |   34% | Branches, and a part too expensive to guess on   |

Times are average minutes. Print this table again with `npm run cases`.

**All the weights and minutes are estimates for teaching.** We have not measured them. When someone who repairs these things gives you real numbers, change them in the case file and put where they came from in `source`.

`lessons.ts` holds four tiny cases. Each starts with one move already made, so that the habit it teaches comes up right away.

`checkup.ts` holds the machines for the checkup: six ideas, with two machines for each. The two share their wiring, marks and minutes. Only the names and the story are different.

`index.ts` lists them all, with the level and the habit each one practices.
