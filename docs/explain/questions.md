# Fifty-seven questions a judge could ask

Try each one out loud, with the file open. There are no answers here on purpose. If you get stuck, read the page for that folder, then try again. Each person on the team should be able to answer any of them.

## The engine

1. `src/engine/solver.ts`: what does `const bad = S & t.failMask` do? Use three parts as an example.
2. `src/engine/solver.ts`: what does the `~` change in `S & ~t.failMask`?
3. `src/engine/solver.ts`: in `costOfTest`, why do we divide by `weight(S)`?
4. `src/engine/solver.ts`: what happens if we delete the line `memo.set(S, lowest)`? Is the answer still right?
5. `src/engine/solver.ts`: `V` calls `Q`, and `Q` calls `V`. Why does this ever stop?
6. `src/engine/solver.ts`: why does `actions` leave out checks that can only read one way?
7. `src/engine/solver.ts`: what is `TIE` for, and what could go wrong without it?
8. `src/engine/solver.ts`: explain `rest &= rest - 1` in `count`. Try it with the number 6.
9. `src/engine/grade.ts`: work out the minutes lost if your first move on the robot is to replace the battery.
10. `src/engine/grade.ts`: someone guesses the right part on the first move. Why is their score not 100?
11. `src/engine/grade.ts`: what is the difference between a "miss" and a "wasted" move?
12. `src/engine/compare.ts`: what does "checking in order" mean here, and why do we compare with it?

## The builder

13. `src/builder/buildCase.ts`: follow `upstream` by hand for the coffee maker's heater. Which bits are on?
14. `src/builder/buildCase.ts`: how does `upstream` notice a loop?
15. `src/builder/buildCase.ts`: the clock light is not a suspect. Why is checking it the best first move?
16. `src/builder/validate.ts`: why is the limit 12 parts, and not 30?
17. `src/builder/validate.ts`: when can no check tell two parts apart? How does `lookAlikes` find them?
18. `src/builder/parse.ts`: someone sends you a file with code in a part's name. What happens?
19. `src/builder/share.ts`: a shared link holds the whole case. Does a website ever see it?

## The game

20. `src/game/rng.ts`: how do we make a part with weight 6 come up six times as often as a part with weight 1?
21. `src/game/rng.ts`: prove to me that the app does not move the fault while I play.
22. `src/game/round.ts`: why do we work out the suspects again each time, and not save them?
23. `src/game/habits.ts`: how does the app decide what I should practice next?
24. `src/cases/robot.ts`: where did the number 6 for the battery come from?

## The rest

25. `src/worker/client.ts`: why does every question get a number?
26. `src/data/classCodes.ts`: what is stored about a student, and what stops them from changing their score?
27. `src/data/db.ts`: where is my data, and how do I delete it?
28. `src/ui/board/layout.ts`: how does the diagram know where to put each box?
29. `src/ui/tokens.css`: how would a person who cannot see red and green play this?
30. `tests/unit/engine.test.ts`: how do you know that the "best" move is really the best?

## The bench

31. `src/ui/bench/scene/moments.ts`: why does every suspect float at the same height?
32. `src/ui/bench/spring.ts`: work out two steps by hand, with `w` = 10 and a step of 0.02 seconds.
33. `src/ui/bench/spring.ts`: what does the `2` in `2 * this.w * this.v` do? What happens with a smaller number?
34. `src/ui/bench/quality.ts`: why do we take the middle time of a few frames, and not the average?
35. `src/builder/lookFor.ts`: why is a "motor cable" a cable? What does the code do with "cable to the motor"?
36. `src/ui/bench/scene/camera.ts`: how does a part end up exactly above its label?
37. Turn off 3D. What can a player no longer do?
38. Your first plan said "no 3D". Why did you change your minds, and how will you know if you were right?
39. `src/ui/bench/photo.ts`: a pixel is lit in 18 of 72 pictures. How bright is it at the end, and what does that look like?
40. `src/ui/bench/rig.ts`: you turn the bench three times around. Why does it not spin three times on the way home?
41. `src/ui/bench/scene.ts`: a computer is too slow. What does `pace()` change, and when does it stop trying?
42. `src/ui/bench/BenchView.tsx`: how does it tell a press on a part from a drag?

## The first visit

43. `src/game/demo.ts`: who chose Wren's moves, and who wrote "a 33% chance"? What would she say about a machine that nobody has seen before?
44. `src/game/meaning.ts`: how does `proof` know which parts to list after "Cleared"?
45. `src/ui/store.ts`: why is the score of a round that Wren plays not saved?
46. `src/ui/screens/play.module.css`: an empty line keeps its space. What went wrong before it did?

## Wren and the coach

47. `src/game/coach.ts`: you replaced the battery and the coach says 33%. Work that out from the marks on the board.
48. `src/game/coach.ts`: my repair fixed the machine, and the coach still says that another move was better. How can that be right?
49. `src/ui/wren/Demo.tsx`: what does `made` stop from happening when someone presses "Next" very fast?
50. `src/ui/wren/Reach.tsx`: why does the hand ask where the button is in every frame, and not only once?
51. `src/ui/screens/Play.tsx`: why is there no coach in a class round?

## Practice that checks you

52. `src/cases/checkup.ts`: how do you know that the second half is not easier than the first?
53. `src/ui/screens/Checkup.tsx`: why do you hide the answers after part 1?
54. Someone gets 2 of 6 before and 5 of 6 after. Does that prove that Hunch teaches? What else could explain it?
55. `src/game/call.ts`: what one question is behind every reason that `missed` gives?
56. `src/builder/buildCase.ts`: what does `couldReadBothWays` leave out, and what went wrong before it did?
57. A lucky player finishes before "the best plan". How can that be, and why is it still the best?
