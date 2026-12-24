# Testing Hunch with people

**Nothing below has been run yet.** Every results table is empty on purpose. Only write down what you measured. If a test does not happen, say so to the judges.

Use codes such as P1 and P2, never names. Ask your advisor what permission you need before testing with other students.

## Test 1: on paper, by December 30

**Question:** is this fun, and do people understand the review?

**You need:** two sheets of paper, a pen, five people, and a laptop that the player cannot see.

1. Draw the robot case large on one sheet. Copy the boxes, the wires, the tally marks and the minutes from the app. Draw the coffee maker on the other.
2. On the hidden laptop, open the robot with one of these round numbers. Do not look up where the fault is.
   Add `#/play?case=robot&round=1001` to the end of the app's address. Use a new number for each person: 1001, 1002, 1003, 1007, 1008.
   For coffee, use `#/play?case=coffee&round=1001`, then 1002, 1003, 1007, 1008.
3. Say this, and nothing else: "One part is broken. Checks and repairs cost the minutes shown. Find it in as little time as you can."
4. When the player picks a move, press it on the laptop. Read out the answer. They cross parts off on the paper.
5. When it is fixed, turn the laptop around and show the review. Say nothing for one minute.
6. Ask: "Do you want to play another one?" Then ask: "Pick a move that cost you time. Why was it weak?"

**Pass:** at least 4 of 5 want another case, and at least 4 of 5 can explain a weak move in their own words. If it fails, change the review before building anything else.

| Code | Case, round | Score | Wants another? | Explained a weak move? What did they say? |
| ---- | ----------- | ----- | -------------- | ----------------------------------------- |
| P1   |             |       |                |                                           |
| P2   |             |       |                |                                           |
| P3   |             |       |                |                                           |
| P4   |             |       |                |                                           |
| P5   |             |       |                |                                           |

## Test 2: the working app, by January 17

**Question:** can a new person use it with no help?

Five new people. Use a private window, so that the welcome sheet opens. Hand over the laptop, and say nothing. Write down which button they press first, "Show me how" or "Just let me play". Write down every place they stop. Then ask them to play the robot. After their first slow move, wait until Wren has spoken, and ask: "What did she just tell you?" Then ask them to build a machine they know with five parts. Time the build.

**Pass:** at least 4 of 5 finish the robot with no help. Nobody asks "what do I do now?" more than once. At least 4 of 5 can say in their own words why the other move was faster. Builds take under 3 minutes.

| Code | Finished robot alone? | Times they asked for help | Build time | Where they stopped |
| ---- | --------------------- | ------------------------- | ---------- | ------------------ |
| P6   |                       |                           |            |                    |
| P7   |                       |                           |            |                    |
| P8   |                       |                           |            |                    |
| P9   |                       |                           |            |                    |
| P10  |                       |                           |            |                    |

## The bench test: keep 3D or cut it? February 1 to 5

**Question:** does the 3D bench help, or is it only nice to look at?

Six people. Three start in 3D, and three start with "Flat view". Each person plays the robot, then switches and plays the coffee maker. After the first check, ask: "What just changed, and which parts could still be broken?"

**Keep it if** at least 5 of 6 answer correctly in 3D, nobody is slower or more confused than with the flat view, and it runs smoothly on the competition laptop. **If not, cut it.** The flat app is complete without it.

| Code | Started in | Correct in 3D? | Correct in flat? | Which did they choose? | What confused them |
| ---- | ---------- | -------------- | ---------------- | ---------------------- | ------------------ |
| B1   | 3D         |                |                  |                        |                    |
| B2   | Flat       |                |                  |                        |                    |
| B3   | 3D         |                |                  |                        |                    |
| B4   | Flat       |                |                  |                        |                    |
| B5   | 3D         |                |                  |                        |                    |
| B6   | Flat       |                |                  |                        |                    |

## Test 3: does it teach? February 8 to 21

**Question:** do people who practice with Hunch make better choices on machines they have not seen?

1. At least 20 students. Give each a code.
2. Flip a coin for each student. Heads: three 15-minute sessions with Hunch. Tails: wait, and use it afterward.
3. Before and after, everyone takes the checkup (`#/checkup`). It has twelve machines they have never seen, and it swaps the order for every second player. The group that waits takes both halves too, with nothing in between.
4. Press "Save as a spreadsheet" on each device. It has the player number, the best moves and the extra minutes, before and after. Write down which player number belongs to which code, and which group.
5. If you can, add one real broken thing, such as a flashlight or a robot with a loose cable, and time both groups.

Do not change the rules of the game during the study.

**Report:** show every person as a dot, with the averages. Report it even if the change is small. Twenty people is a pilot, not proof.

| Code | Group | Before: best moves of 6, extra minutes | After: best moves of 6, extra minutes |
| ---- | ----- | -------------------------------------- | ------------------------------------- |
|      |       |                                        |                                       |

**A small version you can do in January:** 8 to 12 people, one device, no group that waits. Each person does part 1, plays three cases, and does part 2. That is about 15 minutes each. It is weaker, because doing anything twice can help. Say that when you report it.

## Also needed

- [ ] Watch how people use "look around". Do they find it? Does it slow them down?
- [ ] Try the bench on a school laptop, an Android phone and an iPhone. It was only measured on one laptop.
- [ ] Turn the sound on and listen to it.
- [ ] Ask someone who repairs robots for real failure counts and minutes. Put them in `src/cases/robot.ts`, with the source.
- [ ] Three people play each of the eight ready cases.
- [ ] Time the engine on the competition laptop.
- [ ] Try the app with a screen reader. The automatic scan cannot find everything.
- [ ] Scan a class QR code with a real phone.
