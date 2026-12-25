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

## 2026-12-22 · Claude (Claude Code): the repair shop look, and a bench you can turn

**Asked.** Remove every limit on the 3D that the rules do not ask for, make it smooth and good looking, research other designs, and redesign the screens to fit the theme.

**What it looked at first.** Sites that take machines apart (teardown.co.in, pc-anatomy.com), Teenage Engineering's control panels, the game Assemble with Care, yellow test meters, and Haynes repair manuals. We took ideas from them: covers like a manual, a meter for the time, one color for doubt. No picture, code or logo was copied.

**What it made.** All eight whole machines, which run when you fix them. The camera, the long photo, foam trays with a bright hole, the wires and the probe. The meter with its digits, the manual covers, the job tags, and new styles for every screen. `design/pictures.ts` takes the photos.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                                     | Caught by                             |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| The first version ran at about 20 frames a second. It smoothed edges in the most expensive way.             | Measuring frames in real Chrome       |
| While the camera moved, labels lost the word "suspect" for screen readers, and checks could not be reached. | A browser test                        |
| The old photo stayed too long when the camera moved, so everything was seen twice.                          | Looking at screenshots, then the code |
| The play screen was 39 pixels too tall for a 1366 x 768 window.                                             | A browser test, then measuring        |
| On a computer with no graphics chip, testing the 3D froze the page for seconds. Now it does not try.        | A browser test that ran out of time   |
| Turning a phone played the opening again.                                                                   | Looking at screenshots                |

**Measured.** On one laptop (Core i7-1355U, built-in Iris Xe graphics, Chrome, plugged in), turning the bench took 16.6 ms for the middle frame and under 17 ms for nine of ten. That is 60 a second. To keep that pace, one of the three dropped to 85% of the width and height while moving. Which one it was changed from run to run. Run it again with `node scripts/smooth.mjs`.

**Too big to skip explaining.** `src/ui/bench` is now about 4800 lines. Judges can ask about any of it. `photo.ts` is the hardest file. If the team cannot explain it, delete it and let `scene.ts` draw directly: the bench still works, with harder shadows.

**What was not checked.** No person has tried it. No phone, school laptop or screen reader has been used, only Chrome pretending to be a phone. It was not measured on battery. The sounds were not listened to.

**Font added.** Barlow Condensed, Open Font License. List it in the resources document.

**Checked by the team:** not yet.

## 2026-12-23 · Claude (Claude Code): the first visit

**Asked.** The app was confusing for someone new. Look at it the way we looked at the website, and fix it.

**What it found by opening the app as a stranger.** Nothing said that this is a game, or that fewer minutes is better. The marks and "fix 9 min" were not explained. A check said "3 suspects became 1" but not why. With one suspect left, nothing said to fix it. The next step after the review was below the bottom of the screen. "How it works" explained the math, but not how to play.

**What it made.** The welcome sheet, the round with help, the line that says why, a key above the review, and one yellow button for the next step. "Class" in the menu is now "Teachers".

**What AI got wrong, and how it was caught.**

| Mistake                                                                                                                                          | Caught by                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| When a move cleared nothing, the second line was empty and the meter shrank. The bench under it changed size and was drawn again from the start. | A slow browser test, then timing the old and new builds |
| The new part of "How it works" skipped a heading level.                                                                                          | The accessibility scan                                  |
| The "Tap this" pin covered the marks on the label above it.                                                                                      | Looking at a screenshot                                 |

**What was not checked.** No new person has tried it. We think it is clearer. We have not measured that.

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): a cold review

**Asked.** Is this good enough for nationals? Compare it with past winners.

**What it did.** A second AI, which had not seen the app, read it against the official form and listed what was wrong. That is one AI's opinion, not a judge's.

**What it found and changed.** The minutes in the review did not seem to add up. Percentages did not say where they came from. The robot's checks used words like "known-good port". A wall charger was drawn as a battery. The four habits were not explained to teachers.

**What it found and could not change.** Nobody has tested the app. The reflection has empty lines for the team.

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): Wren and the coach

**Asked.** After every move, show the better move and why ours was not good enough. "Show me how" should be a person who thinks out loud and presses the buttons.

**What it made.** Wren, drawn in code, with six moods. `demo.ts` writes her thoughts from the solver. `coach.ts` compares every move with the best one. Her hand points at the real button on the bench. The old round with a pin is gone.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                                                              | Caught by                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| When a guess fixed the robot, the coach said "Ouch" while the robot drove away.                                                      | Looking at a screenshot                                                      |
| On a short laptop screen, the strip covered the lower row of buttons, and once the very button she was pointing at.                  | Looking at a screenshot                                                      |
| Two chances added up to 101%, because each was rounded alone.                                                                        | Looking at a screenshot                                                      |
| Pressing "Next" at the wrong moment could make her press the same button twice.                                                      | Reading the code again. A browser test now presses "Next" as fast as it can. |
| The app stopped working when you left the review. A line that scrolls to the top gave React a promise, and React tried to run it.    | Five browser tests failed                                                    |
| On a slow computer, the welcome sheet could come back after you closed it and reloaded the page.                                     | A browser test failed on a laptop running on battery                         |
| If you had turned the 3D bench, opening a part turned it back. Every time the page was drawn again, the bench took it as a new move. | A browser test for looking around failed                                     |
| Its earlier decision to have no character was wrong for this app.                                                                    | One of us tried it                                                           |

**What was not checked.** No new person has tried it. We do not know if people read what she says.

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): a second cold review, and what other teams made

**Asked.** Compare Hunch with other entries this year and with similar products. Find our weak points, and fix them.

**What it did.** Two AIs that had never seen Hunch worked on their own. One read it against the official form. One read about other teams' public projects and about products like ours. These are an AI's opinions, not a judge's.

**What it found.** One similar product that we did not list: a circuit trainer that also hides a fault and compares you with an expert. It is listed now.

**What it made.** The checkup, "Call it", the verdict that stays on the meter, the rule that Wren adds after a slower move, and smaller files for the 3D bench (37 files in place of 4). The builder no longer offers checks that cannot tell you anything.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                                                       | Caught by                                    |
| ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| The builder sold a check on the broken machine itself, which could only read bad.                                             | The second AI, playing its own machine       |
| Its own words "perfect play" made a lucky round look like a mistake.                                                          | The second AI                                |
| The demo said "no check is faster than trying it" next to a 3-minute check, because it meant "on average" and did not say so. | The second AI                                |
| If you opened a part within a second of your move, the coach never came back.                                                 | The second AI said that the coach was silent |
| It drew a laptop charger as a wall outlet.                                                                                    | The second AI                                |
| The new verdict made the meter wider than a phone.                                                                            | Two browser tests                            |
| A new line in the coach's bars did not fit on the narrowest phone.                                                            | A browser test                               |

**What was not checked.** No person has used the checkup or "Call it". The checkup's two halves have the same numbers, but we do not know if people find them equally hard.

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): a third cold review

**Asked.** Have an AI that had never seen Hunch review it next to two other public entries, and fix what it finds.

**What it did.** It listed what each one does better and worse. These are an AI's opinions, not a judge's.

**What it made.** `alsoProves`, the question about it in the builder, and new words for eight checks.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                              | Caught by                              |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Meter tests with the plug out "cleared" the outlet. The first version had this wrong in three cases. | The new AI, playing the cases          |
| "The laptop says connected" was used as proof that the internet works.                               | The new AI                             |
| The lights case said half the string was dark, and then treated all eight bulbs as suspects.         | The new AI                             |
| It called made-up counts "the repair log".                                                           | The new AI                             |
| The review blamed luck, but did not say whose luck.                                                  | The new AI                             |
| Four browser tests at once were too slow on a laptop, and three failed for no real reason.           | Running the three again, two at a time |

**What was not checked.** Someone who repairs things should read all eight cases. We do not know if the checks in them are what a real technician would do.

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): a fourth cold review, and real repair data

**Asked.** Review Hunch once more with an AI that had never seen it, next to two other public entries. Then find real numbers for at least one case.

**What it did.** It listed what each one does better and worse. The weakest part of Hunch was the AI reflection, because the team has not written its answers yet.

**What it made.** The vacuum case, its four new parts, the whole vacuum on the bench, the script that counts the records, and a test that compares the marks with the counts.

**Data used.** DustUp, Open Repair Alliance, CC BY-SA 4.0. List it in the resources document.

**What AI got wrong, and how it was caught.**

| Mistake                                                                             | Caught by              |
| ----------------------------------------------------------------------------------- | ---------------------- |
| In its first vacuum, no check could tell the circuit board from the motor.          | A unit test            |
| Safer updates broke the promise that the 3D bench works offline on the first visit. | A browser test         |
| "Show me how" hid the last row of parts on a laptop.                                | The cold review        |
| The meter said "none yet" after a move, while the coach was still working it out.   | The cold review        |
| Creases on the dust bag stuck out past its corners.                                 | Looking at the picture |

**What was not checked.** Nobody who repairs vacuums has read the case. The minutes in it are estimates.

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): a fifth cold review

**Asked.** Review Hunch again with a new AI, next to two other public entries.

**What it did.** It listed problems, and it gave scores. We leave the scores of all these reviews out of this log. They move by a few points for no reason, so we use the problems and not the totals.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                                             | Caught by       |
| ------------------------------------------------------------------------------------------------------------------- | --------------- |
| A link to a case that does not exist opened the flashlight, and said nothing.                                       | The cold review |
| With the new update rule, the reviewer got an old version, because another tab with the old version was still open. | The cold review |

**Not fixed.** Once, when a site moves from the old update rule to the new one, a visitor must close all its tabs to get the new version. After that, updates arrive by themselves.

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): a sixth cold review

**Asked.** Review Hunch once more with a new AI, next to two other public entries, and fix what it finds.

**What it made.** Names under the parts on a phone, a play screen that fits a small laptop, two browser tests for those, and a page where the team fills in its answers for the reflection.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                                         | Caught by       |
| --------------------------------------------------------------------------------------------------------------- | --------------- |
| On a phone the parts in the picture had no names.                                                               | The cold review |
| On a small laptop your moves were below the edge of the screen.                                                 | The cold review |
| The description that search engines show still said "perfect troubleshooter", after we stopped using that word. | The cold review |
| The first version of the names was hidden behind the buttons for looking around.                                | A screenshot    |

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): a seventh cold review, and a slow verdict

**Asked.** Review Hunch again next to two other public entries, and fix what it finds.

**What it did.** Two reviewers in a row said that "Last move: checking" stayed on the screen. On this computer it did not, so AI first said that it was only a slow tab. Then a browser test failed for the same reason. We slowed the browser down six times and timed each step.

| What we timed, right after the page opened      | Before       | After         |
| ----------------------------------------------- | ------------ | ------------- |
| The solver has its answer                       | about 0.05 s | about 0.05 s  |
| The verdict is on the screen                    | 2.7 to 5.2 s | 0.04 to 1.0 s |
| The verdict, on a browser slowed down six times | 8.0 to 9.1 s | 0.5 to 1.0 s  |

The answer was ready, but it waited for a pause that only Wren's strip needs, and for the 3D bench to load.

**What AI got wrong, and how it was caught.**

| Mistake                                                                                       | Caught by                  |
| --------------------------------------------------------------------------------------------- | -------------------------- |
| It said that the slow verdict was not real.                                                   | A browser test that failed |
| Then it said that the verdict waits for the review. The solver needs less than 6 ms for each. | Timing it                  |
| If the solver ever failed, the meter would say "checking" forever.                            | Reading the code           |
| The buttons for looking around covered "Leave it" on a small laptop.                          | The cold review            |

**Checked by the team:** not yet.

## 2026-12-24 · Claude (Claude Code): an eighth cold review, and first guesses

**Asked.** Review Hunch again next to two other public entries, and fix what it finds.

**What it did.** The reviewer built a machine of its own and got "fix 10 min", "2 min" and three marks on every part. AI wrote `src/builder/guess.ts`, so that a typed name now gets its own first numbers and its own question. It also moved the buttons for looking around off the checks, and took out comments in the tests that named sections of a plan nobody else can open.

**What AI got wrong, and how it was caught.**

| Mistake                                                             | Caught by                             |
| ------------------------------------------------------------------- | ------------------------------------- |
| It guessed that a new engine takes 25 minutes, and a car battery 3. | Drawing a car and reading the numbers |
| Its new questions filled three lines on a small laptop.             | Looking at a screenshot               |

**A mistake that eight reviews missed.** In the builder, every line after the first was pushed over by one box, so "Fix, min" stood above the wrong one. A reviewer only said that the form was long. Looking at a screenshot of it showed why. Each part is one line now, in `PartRow.tsx`, and a browser test checks that the boxes stay under their headings.

**Not changed.** The reviewer said that the coach covers the bottom of the page on a small laptop. Nothing you can press on the bench is under it, so we left it.

**Checked by the team:** not yet.
