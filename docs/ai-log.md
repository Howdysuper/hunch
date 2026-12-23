# AI log

Every AI-assisted change, written the same day: the tool, what was asked, what it made, and what it got wrong. This feeds the Resources and AI Reflection document.

## 2026-12-22 · Claude (Opus 5.6, Claude Code)

**Asked.** Read the decision document, stop work on ReStart, and build Hunch from it.

**What AI got wrong before this project.** An earlier AI-assisted plan led to ReStart, a CPR coach. That plan said no similar product existed. Later research found one that does (Relay Response), so the originality claim was wrong. Its main measurement was also never checked on a real phone. That is why Hunch starts from math we can prove, and why its docs list similar products openly.

**What it made.** The first version of everything in this repository: the engine, the case builder, eight cases, four lessons, the review, class mode, the tests and the docs. The math came from the plan. The code was written new for Hunch.

**What AI got wrong today, and how it was caught.**

| Mistake                                                                                         | Caught by                                            |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| The first flashlight case could not teach anything: checking in order was already perfect play. | The table that compares each case with in-order play |
| Crossing-off spread out from the power source, not from the part you had just tested.           | Looking at screenshots                               |
| On phones, part names were cut off and the time bar ran off the screen.                         | Looking at screenshots                               |
| A style change put a check on top of the "Replace" button, so parts could not be replaced.      | Browser tests                                        |
| Button labels for screen readers did not match the words on the screen.                         | The accessibility scan                               |
| "How it works" scrolled sideways on phones.                                                     | A browser test at 390 and 320 pixels                 |
| The class QR code held the whole case and was too dense.                                        | Looking at a screenshot                              |

**Design review findings we did not change.** The review tool dislikes the paper color and IBM Plex, but our plan chose both. It also asks for a component library in place of plain buttons and inputs. We kept the plain ones, because they work with the keyboard and are easy to explain.

**What was not checked.** No person outside the project has tried it. All failure counts and minutes are estimates. A QR code has not been scanned with a real phone.

**Checked by the team:** not yet. Write the date and who read which folder here (use roles, not names).

## 2026-12-22 · Claude (Opus 5.6, Claude Code): the look and the 3D bench

**Asked.** Read the "Look and 3D" plan and build it: fix the flat screens first, then add a 3D bench, three designs to choose from, tests and docs.

**What it made.** The files in `src/ui/bench`, the part pictures, `lookFor.ts`, a new `layout.ts`, "the machine turns on" for every case, the time slider and perfect-play picture in the review, the sounds, and the pages in `design/`. The plan came with a small prototype. We used its idea, and wrote the code new. The empty hole in the shape of each part was the AI's idea.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                                        | Caught by                         |
| -------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| The first camera was so close that the mat looked like a road going into the distance, and labels hung off it. | Looking at screenshots            |
| The speed test timed a bench that was already closed. It read 0.2 ms and chose the wrong quality.              | Printing the measured times       |
| In the flat view, the green "current" never showed after a fix, because another style rule was stronger.       | Looking at screenshots            |
| The greenhouse board was 1,500 pixels tall, because every branch got its own row.                              | Looking at screenshots            |
| Long names were still cut off on phones after the first redesign.                                              | Looking at screenshots            |
| The first test for "the bench rests" compared pictures and failed for the wrong reason. It counts frames now.  | Looking at both pictures          |
| The first move could stutter for about 0.13 seconds, while the graphics card got ready.                        | Measuring frames on a real laptop |

**Over the size we aimed for.** The plan asked for less than 600 lines in `src/ui/bench`. It is about 1,100, because there are 23 shapes and not 17, and each file explains itself. If the team cannot explain a part of it, cut that part.

**What was not checked.** No person has tried the bench. It was measured on one laptop only. The sounds were not listened to by a person.

**Library added.** [Three.js](https://threejs.org) 0.188, MIT license. List it in the resources document.

**Checked by the team:** not yet.
