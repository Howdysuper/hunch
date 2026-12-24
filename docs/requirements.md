# Requirements

Hunch teaches people to find what is broken. You draw a machine, the app hides a fault in it, and every check you make is graded against the best plan.

**Who it is for:** students, robotics teams, and teachers. **Theme:** people practice a skill, learn from the review, and teach by building cases for others.

| #   | Feature            | Done when                                                                                                                   | Needed by   |
| --- | ------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | Play               | A new person can start and finish the robot case with no help.                                                              | January 17  |
| 2   | Review             | Every move shows minutes lost, a grade and a reason. You can step back through the game and see the suspects at each point. | January 17  |
| 3   | Case builder       | A new person builds a five-part case in under 3 minutes, and it plays correctly.                                            | January 31  |
| 4   | Lessons and habits | Four short playable lessons. The app picks the next case from your weakest habit.                                           | February 7  |
| 5   | Nine ready cases   | Each has been played by three people and has a source or an "estimate" label for its weights.                               | February 7  |
| 6   | Class mode         | A teacher shares a case, imports results by file or QR code, and sees which habit the class needs. Nicknames or codes only. | February 14 |

"Done when" is about people, not code. A feature with working code is **built**, and becomes **done** only after the people test in [study.md](study.md).

## Where each feature stands (December 24, 2026)

| #   | Feature            | Built and tested by code | Tested by people |
| --- | ------------------ | ------------------------ | ---------------- |
| 1   | Play               | Yes                      | Not yet          |
| 2   | Review             | Yes                      | Not yet          |
| 3   | Case builder       | Yes                      | Not yet          |
| 4   | Lessons and habits | Yes                      | Not yet          |
| 5   | Nine ready cases   | Yes, one has real odds   | Not yet          |
| 6   | Class mode         | Yes                      | Not yet          |

## The first visit (added December 23, 2026)

| Rule                                                                             | Checked by                              |
| -------------------------------------------------------------------------------- | --------------------------------------- |
| The first screen says what Hunch is, what winning means, and what the labels are | A browser test                          |
| "Show me how" shows a person thinking, and works with only the keyboard          | A browser test                          |
| The sheet opens by itself once, and never on top of a shared case                | A browser test                          |
| The app never says something that the hidden fault proves wrong                  | A unit test on 320 random games         |
| Every move is put next to the best one right away, with the reason               | Unit tests on random games              |
| Every number that Wren says matches the solver                                   | A unit test on 240 rounds               |
| Nobody gets advice in a class round                                              | A browser test                          |
| **A new person can start with no help from us**                                  | **Not done yet: Test 2, by January 17** |

## Practice that checks you (added December 24, 2026)

| Rule                                                                              | Checked by                            |
| --------------------------------------------------------------------------------- | ------------------------------------- |
| The two halves of the checkup have the same wiring, marks and minutes             | A unit test                           |
| The answers stay hidden until both halves are done                                | A browser test                        |
| Every question in "Call it" rules out at least one part, and never the broken one | A unit test on 1,000 questions        |
| Every reason it gives is true                                                     | A unit test on 1,000 questions        |
| The builder never offers a check that can only read one way                       | A unit test                           |
| **People get better on machines they have not seen**                              | **Not done yet: Test 3, in February** |

## Builder rules

- 3 to 12 parts. Each part has one feeder or is the source.
- If the drawing loops back on itself, name the part where it happens.
- Warn if no check can separate two suspects.
- Show how much better the best plan is than checking parts in order.
- Share a case as a file or a QR code. No account and no server.
- Any case with wall power starts with "Unplug it first. Do not open powered equipment."

## What the engine assumes

- Exactly one part is broken.
- Checks never lie, and a replacement always fixes its own part.
- Failure weights are teaching estimates unless a source is listed.

These are shown in the app on the "How it works" screen.

## The 3D bench (added December 22, 2026)

The first plan left out 3D. [Decision 11](decisions.md) says why we changed our minds.

| Rule                                                                 | Checked by                             |
| -------------------------------------------------------------------- | -------------------------------------- |
| The flat board shows first, and always works by itself               | A browser test without 3D              |
| All nine cases can be played on the bench                            | Browser tests, mouse and keys          |
| Every suspect floats at the same height, so it gives no hints        | Reading `know()` in `scene/moments.ts` |
| Labels and buttons never move, and are real page elements            | A browser test                         |
| It works offline, and obeys "reduce motion"                          | Browser tests                          |
| Any machine someone types gets real shapes, and old links still open | Unit tests                             |
| **Keep or cut: six people try both views, February 1 to 5**          | **Not done yet**                       |

We do not claim that 3D teaches better. Nobody has tested that.

## Left out on purpose

- A chatbot, or any AI inside the app. It needs the internet, and it would hide the part we want to explain.
- Accounts, a server or cloud storage.
- Walking around in 3D, a camera that spins by itself, sparks and explosions, and downloaded 3D models. (You can turn the bench by hand. [Decision 16](decisions.md) says why.)
- Streaks, coins or badges. The review is the reward.
