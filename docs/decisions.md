# Decisions

One entry per choice that shaped the code.

## 1. Exact dynamic programming finds the best move

- **Why:** it gives perfect answers for cases this size, and we can prove them with a second program.
- **Turned down:** picking the check with the most information per minute. It is simpler, but only averaged 95 against perfect play in the test that came with our plan.

## 2. Score the decision, not the result

- **Why:** a lucky guess should not teach a bad habit.
- **Turned down:** scoring by total time.

## 3. The fault is chosen before play, from the round number

- **Why:** fair and repeatable. The app cannot cheat, and a judge can replay the same round.
- **Turned down:** moving the fault as you play.

## 4. No server

- **Why:** it works offline and stores nothing about students online.
- **Turned down:** accounts and a database.

## 5. Suspects are bits in one number

- **Why:** splitting a list is one `&`, and the list itself is the key for saved answers.
- **Turned down:** arrays of names. They are slower, and need sorting before they can be a key.

## 6. Ready cases are drawings too

- **Why:** every ready case goes through the same converter as a case you draw, so there is one rule to explain, and any case can be opened in the builder and changed.
- **Turned down:** writing the answers for each case by hand.

## 7. At most 12 parts

- **Why:** each extra part doubles the number of suspect lists (12 parts is 4,095 lists).
- **Turned down:** no limit. We would have to switch to an approximate method.

## 8. The project name stays Hunch, and the web address does not use it

- **Why:** other products are already called Hunch, including a prediction app. The address says what you do instead: find the fault. It also has no person, school or team in it.
- **Turned down:** renaming now. The team can still pick a new name before slides are made. The name is shown in `index.html`, `vite.config.ts`, `src/App.tsx`, `src/ui/screens/How.tsx` and the docs.

## 9. A class QR code holds a case's id, not the whole case, when it can

- **Why:** the first version put all of the robot case into the QR code. It worked, but it was so dense that a phone would struggle to scan it.
- **Turned down:** a short link service. It would need a server and the internet.

## 10. Screens other than Play load when you open them

- **Why:** the QR code tools are a third of the code, and a first-time player does not need them. The service worker still saves everything for offline use.
- **Turned down:** one big file.

## 11. We changed our minds about 3D

- **Before:** the requirements said "no 3D machines", because 3D is often decoration and we could not explain a big 3D program.
- **What changed:** we found a job for it. A part that floats means "I am not sure about this one", and a part that settles means "this one is fine". The picture now shows the list of suspects, which is the thing the app teaches.
- **What keeps it honest:** the game does not need it. The flat board has the same labels in the same places, and slow computers never load a slow bench.
- **Turned down:** 3D with no flat version. We also turned down a camera you can move, and then changed our minds. See decision 16.
- **Still open:** six people try both views on February 1 to 5. If it does not help, or slows people down, we cut it.

## 12. Parts are made by code, not downloaded

- **Why:** anyone can type a machine that we never thought of. 23 shapes made from boxes and rods cover almost any name, and the last word of the name picks one: a "motor cable" is a cable. There is no license to track, and no model to load.
- **Turned down:** 3D models from the internet. They would not match each other, and we could not make one for a machine that a judge just invented.

## 13. An empty hole in the shape of the part

- **Why:** workshops paint the outline of each tool on the wall, so you can see what is missing. A suspect leaves its hole empty. You can count the holes without reading a word.
- **Turned down:** an instruction sheet, and parts on threads. The design pages that compared them are gone from the project, but are still in its history.

## 14. The flat pictures are photos of the 3D parts

- **Why:** one kit to change, and both views always agree. The foam, the parts and the nine covers are 66 pictures, and about 510 KB together. They load as they are needed.
- **Turned down:** drawing a second set of icons by hand.

## 15. Branches share a row

- **Why:** each branch used to get its own row, so the greenhouse needed five rows and a lot of scrolling. Now a branch runs back underneath the part that feeds it, and it needs three.
- **Turned down:** letting people drag the boxes around.

## 16. You can turn the bench after all

- **Before:** we turned down a camera you can move, because it is one more thing to learn.
- **What changed:** people try to grab a 3D object. If nothing happens, it feels like a picture. So you can turn it, but you never have to.
- **What keeps it simple:** home is the one view where every label is on its part. Any move you make brings you back there, and so does the "Back to the bench" button. Every drag also has a button.
- **Still open:** the test on February 1 to 5 has to show that turning the bench does not slow people down. If it does, remove `useHand` in `BenchView.tsx`, and the rest still works.

## 17. A long photo while nothing moves

- **Why:** soft shadows need many pictures added together, and that is too slow for a moving scene on a laptop. But this bench rests most of the time. So while it moves, it draws one quick picture for each frame. When it stops, it takes 72 pictures with the light moved a little each time, and shows the average. Then it stops drawing.
- **Turned down:** smoothing every moving frame four times over (called MSAA). On our laptop it was the largest cost of all. A cheaper way of smoothing edges looks almost the same while things move.

## 18. It looks like a repair shop

- **Why:** the first look was cream paper with dark boxes, which could be any app. Now each thing on the screen is a thing in a workshop: a cutting mat, foam trays, job tags, a yellow test meter, a tape measure for time, and repair manuals for the cases.
- **What it still has to do:** colors keep one meaning. Orange is a suspect, green is cleared, and blue is a check. Each one also has a word.
- **Turned down:** screws, rust and brushed metal on the buttons. They would be decoration.

## 19. A welcome sheet, and one round with help

- **Before:** no welcome page, so that a new person could make a move in seconds.
- **What changed:** the first screen never said that this is a game, what winning means, or what the marks and the minutes on a label are. With one suspect left, nothing said to fix it. We found this by opening the app as if we had never seen it.
- **What we did:** a sheet opens once, on the first screen only. "Show me how" plays round 1000 of the flashlight with the next move pinned. "Just let me play" is one press away, so a move is still seconds away.
- **What keeps it honest:** the pin is the solver's best move, not a script, so it still helps someone who does something else. The score of a round with help is not saved.
- **Turned down:** a cartoon guide that talks. The yellow meter already tells you what happened, so it does the talking. (We changed our minds. See decision 22.) We also turned down a video, which nobody can press.
- **Still open:** no new person has tried it. Test 2 in [study.md](study.md) has to show that nobody asks "what do I do now?" more than once.

## 20. Say why a check cleared a part

- **Why:** "3 suspects became 1" is a result, not a reason. The reason is what Hunch teaches, so it is now under every reading: "Everything up to Switch works. Cleared: Batteries, Switch."
- **What it does not say:** which move is best. (Since decision 22, the coach says that, but only after you have moved.)
- **Turned down:** saying it only in the first round. Harder machines are where people need the reason most.

## 21. Choices and luck, side by side

- **Before:** the review said "Fixed in 51 min. Perfect play takes 35 min", and then "4.3 min lost". A reader expects 16, so the review looked wrong.
- **Why both are right:** 4.3 is what the choices cost on average. The rest is where the fault happened to be. A good plan can still have a slow day.
- **What we did:** one sentence splits the gap into choices and luck, and the two add up. `whereTimeWent` in `src/game/review.ts` writes it, and a test checks the sum. A chance now shows its marks: "33% chance (6 of the 18 marks left)".
- **Turned down:** showing only the minutes on the clock. That would grade luck, and this app grades choices.

## 22. Wren, and advice after every move

- **Before:** "Show me how" opened a round with a yellow pin on the next button. It told you what to press, but not how to think. And the reasons for a slow move came at the end of the round, too late to use.
- **What changed our minds:** one of us tried it and said that it "just takes the user to the test case". In [decision 19](#19-a-welcome-sheet-and-one-round-with-help) we turned down a character who talks. That was wrong, because thinking is the thing we teach, and you cannot see a yellow pin think.
- **What we did:** Wren, a repair tech, plays a robot round while you watch. She wants to guess, works out the odds, and checks first. Her hand presses the same buttons that you press. After every move you make, she puts it next to the best one and points at it on the bench.
- **What keeps it honest:** she is not a chatbot and not a recording. Every move, chance and minute she says comes from the solver that grades you, and tests compare them. When you get lucky, she says that it was a gamble.
- **When she is quiet:** in class rounds, because everyone plays the same round for a result. Anyone can turn the coach off, and it stays off.
- **What it costs:** the coach points at a move you could still make next, so a round with the coach is easier than one without it. A best score with the coach on is a practice score. That is why class results have no coach.
- **Turned down:** taking the move back so that you can try again. In a real repair, the minutes are gone.
- **Still open:** we do not know if people read it or press "Got it" without reading. Test 2 in [study.md](study.md) asks.

## 23. "The best plan", not "perfect play"

- **Before:** a lucky round said "Fixed in 12 min. Perfect play takes 14 min." Nobody can beat perfect, so it looked like a mistake.
- **What we did:** we call it "the best plan" everywhere, and the review says what it is: the fastest move on average at every step. It does not know the answer, so luck can beat it.
- **Turned down:** hiding lucky rounds. Luck is part of what the review explains.

## 24. The builder only offers checks that can tell you something

- **Before:** the builder gave every part a check. If you built "Wall plug > Charger > Battery" and the battery did not work, it still sold you "Check Battery" for 2 minutes. You already knew the answer.
- **What we did:** `couldReadBothWays` in `src/builder/buildCase.ts` leaves out a check that reads the same whichever suspect is broken. A check also asks a real question now.
- **Turned down:** showing it with a warning. A choice that is never right only teaches people to read warnings.

## 25. The checkup

- **Why:** we cannot say that Hunch teaches anything until we measure it. A test on paper is slow, and copying numbers by hand makes mistakes.
- **What we did:** six ideas, and two machines for each. The two have the same wiring, marks and minutes, but another story and other names, so the math of the two halves is equally hard. You make only the first move, because that is where the choice is. Answers stay hidden until both halves are done. Every second player starts with the other half.
- **What it cannot do:** it does not show **why** someone got better. Playing twice can help by itself. That is why [study.md](study.md) still needs a group that waits.
- **Turned down:** asking "did you learn something?" People say yes to be kind.

## 26. "Call it": you cross the parts off

- **Why:** in a round, Hunch crosses parts off for you. You can play well and never do that step in your head. In a real garage nobody does it for you.
- **What we did:** a drill of five machines. You see what a check read, and you tap the parts it rules out. When you are wrong, the reason is always the same question: "If this part were broken, what would the check read?"
- **Turned down:** asking this inside every round. It would slow down the game, and the coach already talks after each move.

## 27. A check proves only what it can see

- **Before:** every check on a part cleared all the parts before it. For the coffee maker, a meter that beeped on the thermal fuse also "cleared" the outlet. A real repair person would say that is wrong, and they would be right: that test is done with the plug out of the wall.
- **What we did:** a check can say what it proves (`alsoProves`). Voltage checks still prove the whole path. Meter tests on one part prove only that part. The Wi-Fi case is the clearest one: "connected" proves the laptop's Wi-Fi, but not the internet.
- **What changed:** the coffee maker's best plan still starts with the clock light, but the meter tests after it are worth less. The builder asks "A good check clears: every part up to here, or only this part".
- **Turned down:** working it out from the words of the check. A guess that is wrong would teach something false.
- **Also changed:** the marks on a part were called "past failures" and "the repair log". Nobody kept a log. They are estimates, so now they say so.

## 28. One case with real odds

- **Before:** every mark in every case was our guess. The whole game is about using the odds, so a judge or a student can fairly ask where they come from.
- **What we did:** the vacuum case. In 2022, volunteers sorted 3,165 vacuum repair notes from community repair events by the kind of fault. 2,080 of them fit a part in our case, and one mark is about 50 of those. The counts are in `data/`, with a script that counts them again.
- **What is still a choice:** [data/README.md](../data/README.md) lists it. The biggest one is that blockages count with the hose. People who clear a clog at home are not in the data either.
- **What the case taught us:** our first version had no check that could tell the circuit board from the motor. A test that looks for this stopped it. The power light is that check now.
- **Turned down:** calling the minutes real too. The records do not say how long a repair took.

## 29. An update never interrupts a round

- **Before:** when a new version was ready, the page loaded again by itself, even in the middle of a round.
- **What we did:** a new version swaps in only before the first tap or key. After that, it waits for the next visit.

## 30. The builder guesses the first numbers

- **Before:** every part you typed got 3 marks, 10 minutes to fix and 2 minutes to check. So every custom machine had the same best plan: split the line in half. A cold review built one and saw the same three numbers everywhere.
- **What we did:** `src/builder/guess.ts` guesses from the name. A fuse is quick to replace, and a motor is not. It also asks what you would really look at: "Any power after the fuse?" instead of "Does it work as far as the fuse?"
- **What it cannot do:** these are estimates close to our nine ready cases, not data. The builder says so above the parts. A name that it does not know still gets 3, 10 and 2.
- **Turned down:** asking an AI service for the numbers. It would need the internet, and nobody could explain where a number came from.
