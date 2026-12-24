# Resources and AI reflection (draft)

This draft uses only what is in [ai-log.md](ai-log.md). Lines marked **Team** are for you to write. Put the sources into APA or MLA format, and keep the finished document to four pages.

## How we used AI

We used Claude (Opus 5.6, in Claude Code). It wrote most of the first version of the code, the tests and these documents on December 22, 2026, from a plan that was also written with AI help.

**Team:** what did you decide, change or write yourselves? Which parts can each person explain?

The app itself has no AI in it. Wren is not a chatbot: the solver writes her facts, and people can read every line that makes her talk. We left a chatbot out on purpose, because it can be wrong, it needs the internet, and we could not explain its answers.

**Team:** say which of these choices were yours, and which you only agreed with.

## How we checked it

- **The math.** A second program with no shortcuts solves 300 random cases. Both give the same answer every time.
- **The example game.** The six moves in our plan give the same minutes lost and the same score, 39.
- **The app.** A browser plays whole games with the mouse and with only the keyboard, and plays offline.
- **A second opinion.** AIs that had never seen Hunch scored it and looked for mistakes. They found real ones, listed below. They are not judges, and they are not students.
- **Not checked yet:** whether people enjoy it, understand it or learn from it. See [study.md](study.md).

## What AI got wrong

1. **It said our first idea was new.** An earlier AI-assisted plan led us to build ReStart, a CPR coach, and claimed that no similar product existed. Later research found one that does. Now we list similar products inside the app.
2. **It built a claim nobody had measured.** ReStart said that it measured the depth of a push. That was never checked against a ruler.
3. **Its first flashlight case taught nothing.** Checking in order was already perfect play. A test that compares the two showed this, and the numbers were changed.
4. **It covered up a button.** A small style change put a check on top of the "Replace" button, so nobody could replace a part. The browser tests caught it.
5. **Its first class QR code was too dense to scan easily.** It now sends the name of a ready case, not the whole case.
6. **It forgot the newcomer.** The app worked, but its first screen never said that it was a game or how to win. One of us asked if a newcomer would understand it, and the answer was no. AI then added a welcome sheet and a first round with a pin on the next button. One of us tried that and said it did not help, because it showed what to press but not how to think. So AI built Wren, who thinks out loud.
7. **It called its own answer "perfect".** A lucky player finished sooner than "perfect play", which made no sense. It is the best plan **on average**, and now the app says so.
8. **It sold a useless check.** On a machine you build yourself, it offered to test the part that you already knew was not working. Now the builder leaves out any check that can only give one answer.

**Team:** which of these surprised you? What will you do differently next time?

## What we learned

**Team:** write this together, after the tests with people.

## Resources

**Ideas and similar products**

**Team:** open every link before you cite it, and write the date you read it.

- Collins, C. (2026). "Fault-finding trainer." geekychris.github.io/tools/fault-finder. Read December 24, 2026.
- de Kleer, J., and Williams, B. C. (1987). "Diagnosing Multiple Faults." _Artificial Intelligence_.
- Faultpath. faultpath.org. Read December 22, 2026.
- Faultline101. faultline101.com. Read December 22, 2026.
- Qualtech Systems. "TEAMS-RDS Training Center Demo Guide." teamqsi.com.
- Relay Response. relayresponse.com. Read December 22, 2026.

**Software and fonts**

- @fontsource/ibm-plex-mono 5.3.2 (OFL-1.1)
- @fontsource/ibm-plex-sans 5.3.1 (OFL-1.1)
- Barlow Condensed (OFL-1.1), from https://github.com/jpt/barlow
- dexie 4.4.7 (Apache-2.0)
- jsqr 1.4.0 (Apache-2.0)
- lz-string 1.5.0 (MIT)
- qrcode 1.5.4 (MIT)
- react 19.3.1 (MIT)
- react-dom 19.3.1 (MIT)
- zustand 5.1.1 (MIT)
- three 0.188.0 (MIT), for the 3D bench
- vite 8.4.5 (MIT)
- vite-plugin-pwa 2.0.0 (MIT)
- typescript 5.9.3 (Apache-2.0)
- vitest 5.1.2 (MIT)
- @playwright/test 1.66.1 (Apache-2.0)
- @axe-core/playwright 4.14.1 (MPL-2.0)
