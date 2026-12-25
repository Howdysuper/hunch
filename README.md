# Hunch

[![checks](https://github.com/Howdysuper/hunch/actions/workflows/ci.yml/badge.svg)](https://github.com/Howdysuper/hunch/actions/workflows/ci.yml)

**Something is broken. Find it in the fewest minutes.**

Draw any machine by saying what feeds what. Hunch hides a fault in it. You run checks or replace parts, and each one costs time. After every move, Wren the repair tech shows you if there was a faster one, and why. Then the review grades the whole round against the best plan, in minutes.

**Play it: https://find-the-fault.pages.dev**

## What makes it different

Nobody writes the answers. You give the wiring, and Hunch works out what every check would tell you and what the best move is, for any machine with 3 to 12 parts. So a student, a teacher or a robotics team can make a fully graded case in about a minute.

It also checks itself. The checkup (add `#/checkup` to the address) gives a player six new machines before practice and six matched ones after, and counts the minutes. "Call it" makes you cross off the parts yourself before Hunch does.

## Similar products

Practicing fault finding on a computer is not new. These came first:

| Product                                                                      | What it does well                                               | What Hunch does that it does not                                                   |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [Fault-finding trainer](https://geekychris.github.io/tools/fault-finder/)    | Simulates real circuits, and shows what an expert would measure | Works on any machine you draw, not only circuits, and grades every move in minutes |
| [Faultpath](https://faultpath.org), [Faultline101](https://faultline101.com) | Factory scenarios for technicians                               | Anyone can make a graded case, with no answers to write                            |
| [TEAMS-RDS](https://teamqsi.com)                                             | Compares a trainee with its own best choice                     | Free, offline, no account, and made for students                                   |

We compared what their public pages show. We have not used the paid ones.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

Open the address it prints.

## Test it

```
npm test           # the engine, cases, builder and review
npm run cases      # the best plan against checking in order, for every case
npm run build      # check the types and make the finished app in dist/
npm run e2e        # play it in a real browser (needs Chrome, and the build above)
```

## How it works

The list of suspects is one number, with one bit for each part. The solver tries every useful move from a list, works out the average minutes each would lead to, and keeps the cheapest. It saves each answer so that no list is solved twice. Your grade is the cost of your move minus the cost of the best move.

Start with [docs/explain/solver.md](docs/explain/solver.md), which works out one move by hand.

| Folder         | What is in it                           | Explained in                          |
| -------------- | --------------------------------------- | ------------------------------------- |
| `src/engine`   | The math                                | [engine.md](docs/explain/engine.md)   |
| `src/builder`  | Turns a drawing into a case             | [builder.md](docs/explain/builder.md) |
| `src/cases`    | Nine cases and four lessons             | [cases.md](docs/explain/cases.md)     |
| `src/game`     | The rules of a round, review and habits | [game.md](docs/explain/game.md)       |
| `src/worker`   | Runs the math in the background         | [worker.md](docs/explain/worker.md)   |
| `src/data`     | What is saved on this device            | [data.md](docs/explain/data.md)       |
| `src/ui`       | The screens                             | [ui.md](docs/explain/ui.md)           |
| `src/ui/bench` | The 3D bench                            | [bench.md](docs/explain/bench.md)     |
| `data`         | Counts from 3,165 real vacuum repairs   | [data](data/README.md)                |
| `design`       | Photographs the parts. Not in the app   | `npm run pictures`                    |

More: [requirements](docs/requirements.md), [decisions](docs/decisions.md), [AI log](docs/ai-log.md), [testing with people](docs/study.md), [judge questions](docs/explain/questions.md), [reflection draft](docs/reflection-draft.md).

## How we know it is right

- A second program that tries every sequence, with no shortcuts, agrees with the solver on 300 of 300 random cases.
- The best plan always scores 100, and a tie for best counts as best.
- A browser plays full games with the mouse, with only the keyboard, and with no internet. It plays all nine cases on the 3D bench too. (On GitHub, without the animations, because its computers have no graphics chip.)
- First visit on a slow phone connection (Chrome's "Slow 4G" numbers with a 4x slower processor, measured on 24 December 2026): ready to play in 7 to 10 seconds over three tries, with about 300 KB downloaded. The 3D bench adds about 180 KB after that. Later visits load from the device, even with no internet.

## What it does not do

- It assumes one broken part, checks that never lie, and repairs that always work.
- The marks (how often a part fails) in the vacuum case come from [2,080 real repairs](data/README.md). In the other eight cases they are **estimates**, and so are the minutes in all nine.
- **It has not been tested with people yet**, so we cannot say that it teaches anything.
- It is practice, not a repair guide for real powered equipment.

## The 3D bench

Parts you suspect float above the bench. When a check clears one, it settles into its place. It is made with [Three.js](https://threejs.org) (MIT license), and every part is built by our code. Drag to turn the bench, and pinch or scroll to come closer. When you fix the fault, the camera goes to the whole machine and it runs. On a slow computer, or with "Flat view", you get pictures of the same parts, and nothing else changes.

Titles use [Barlow Condensed](https://github.com/jpt/barlow) (Open Font License). The license is in `src/ui/fonts`.

## Data

The vacuum case uses [DustUp](https://github.com/openrepair/data/tree/master/quests/vacuums) by the Open Repair Alliance ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). We counted the records. `data/` has the counts and how to count them again.

## Privacy

No account and no server. Cases, scores and class results stay on your device, and "Delete everything" on the "How it works" screen erases them.

## Put it online

```
npm run build
npx wrangler pages deploy dist --project-name find-the-fault
```

The `dist` folder is a plain website, so any web host works.

## License

[MIT](LICENSE)
