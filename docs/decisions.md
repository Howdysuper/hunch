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
