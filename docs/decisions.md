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
