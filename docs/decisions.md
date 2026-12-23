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
- **Turned down:** 3D with no flat version, and a camera you can move. Moving the camera is one more thing to learn, and it does not help you find the fault.
- **Still open:** six people try both views on February 1 to 5. If it does not help, or slows people down, we cut it.

## 12. Parts are made by code, not downloaded

- **Why:** anyone can type a machine that we never thought of. 23 shapes made from boxes and rods cover almost any name, and the last word of the name picks one: a "motor cable" is a cable. There is no license to track, and no model to load.
- **Turned down:** 3D models from the internet. They would not match each other, and we could not make one for a machine that a judge just invented.

## 13. An empty hole in the shape of the part

- **Why:** workshops paint the outline of each tool on the wall, so you can see what is missing. A suspect leaves its hole empty. You can count the holes without reading a word.
- **Turned down for now:** an instruction sheet and parts on threads. All three are in `design/`, for the team to choose from. Run `npm run dev` and open `/design/`.

## 14. The flat pictures are photos of the 3D parts

- **Why:** one kit to change, and both views always agree. All 26 pictures together are 56 KB.
- **Turned down:** drawing a second set of icons by hand.

## 15. Branches share a row

- **Why:** each branch used to get its own row, so the greenhouse needed five rows and a lot of scrolling. Now a branch runs back underneath the part that feeds it, and it needs three.
- **Turned down:** letting people drag the boxes around.
