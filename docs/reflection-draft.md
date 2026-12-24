# Resources and AI Reflection (draft)

These are the questions on TSA's official form (2027 and 2028 guide, Forms Appendix, pages 405 and 406). Ask your advisor for the form, and copy the finished answers onto it. Four pages at most. No names and no school.

The facts below come from [ai-log.md](ai-log.md). Lines marked **Team** are questions that only you can answer. The form is not complete until you have, and AI should not write them for you.

## 1. Program resources used

React and TypeScript (the screens), Vite (the build), Three.js (the 3D bench), Dexie (saving on the device), Zustand (the round being played), qrcode and jsQR (class codes), lz-string (short links), Vitest and Playwright (tests), axe (accessibility), GitHub (history and automatic checks), and Cloudflare Pages (the website). Every source is listed at the end.

**Did you use AI?** Yes, so questions 4 to 8 apply.

## 4. Format of AI use

**Both.** AI made code and text, and it looked for information.

## 5. AI tools used

Claude (Anthropic), in Claude Code and in the Aside browser. The app itself has no AI in it.

## 6. AI use explanation

**Context: what did you give the AI?** The TSA theme and rating form, a written plan, and rules for the work: no server, no accounts, no chatbot in the app, plain words, and no file that a student could not explain.

**Role: what did you use it for?** Most of the first version of the code, the tests and the documents. Finding similar products. Reviewing the app as if it had never seen it.

**Action and outcomes: what did you ask it to do?**

| We asked for                                                         | What came out                                                                             |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| A solver that finds the fastest move, and proof that it is right     | The engine, and a second program with no shortcuts that agrees on 300 of 300 random cases |
| A bench that shows doubt, not decoration                             | 3D parts that float while they are suspects                                               |
| A person who thinks out loud, because a pointing arrow did not teach | Wren, whose every number comes from the solver                                            |
| A cold review by an AI that had never seen the app                   | A list of real mistakes, some of them below                                               |

**Team:** what did each of you decide, write or change? Which parts can each of you explain without notes?

## 7. Effectiveness

**How did you check it?** The math has a second program to agree with. A browser plays whole games with the mouse, with only the keyboard, and with no internet. The facts about other products were read on their own pages.

**Was it wrong or misleading?** Yes, many times. These changed the project the most:

1. **It said that our first idea was new.** An earlier plan led us to a CPR coach, and claimed that nothing like it existed. Later research found one. We stopped, and now we list similar products inside the app.
2. **Its first case taught nothing.** Checking the flashlight in order was already the best plan. A table that compares the two showed it.
3. **It forgot the newcomer.** The first screen never said that this is a game. It added a pointer to the next button. One of us tried it, and said that it showed what to press but not how to think. That is why Wren exists.
4. **It called its own answer "perfect".** Then a lucky player finished sooner than "perfect play". It is the best plan **on average**, and now the app says so.
5. **It sold a useless check.** On a machine you build yourself, it offered to test the part that you already knew was broken.

**What the checks could not see.** All the tests passed while numbers 3, 4 and 5 were in the app. Tests find code that does the wrong thing. They do not find a screen that says the wrong thing. People and slow reading found those.

**What we still do not know.** No student outside the project has used Hunch, so we cannot say that it teaches. The checkup in the app is there to find out.

**Team:** which of these did you find yourselves? What would you do differently?

## 8. Ethical reflection

Facts you can use:

- There is no AI in the app, so nobody who plays it depends on one. Every sentence that Wren says comes from code you can read.
- No account and no names. Nothing that a student does leaves the device.
- The marks in the vacuum case come from 2,080 real repairs, and the app names the source. All the other marks are labeled as estimates, because nobody measured them.
- AI wrote most of the first version. This form says so, and so does the log.

**Team:** the form asks how you made sure that the work shows **your own** ideas, understanding and creativity, and how you avoided relying on AI too much. Answer honestly, and with examples.

## Sources (APA 7)

**Ideas and similar products**

- Collins, C. (2026, November 5). _Fault-finding trainer_. https://geekychris.github.io/tools/fault-finder/
- de Kleer, J., & Williams, B. C. (1987). Diagnosing multiple faults. _Artificial Intelligence, 32_(1), 97–130. https://doi.org/10.1016/0004-3702(87)90063-4
- _Faultline101: Train troubleshooters, not parts-changers_. (2026). https://faultline101.com
- _Faultpath: The answer only counts if you can show why_. (n.d.). Retrieved December 22, 2026, from https://faultpath.org
- Open Repair Alliance. (2022). _DustUp: A quest for fault types_ [Data set]. CC BY-SA 4.0. Counted, not copied. https://github.com/openrepair/data/tree/master/quests/vacuums
- Qualtech Systems. (2026). _TEAMS-RDS_. https://teamqsi.com
- _Relay Response: CPR readiness for everyone_. (n.d.). Retrieved December 22, 2026, from https://relayresponse.com

**Software**

- Anthropic. (2026). _Claude_ [Large language model]. https://claude.ai
- Day, R. (2024). _qrcode_ (Version 1.5.4) [Computer software]. MIT License. https://github.com/soldair/node-qrcode
- Deque Systems. (2026). _axe-core for Playwright_ (Version 4.14.1) [Computer software]. MPL 2.0. https://github.com/dequelabs/axe-core-npm
- Fahlander, D. (2026). _Dexie.js_ (Version 4.4.7) [Computer software]. Apache 2.0. https://dexie.org
- Fu, A. (2026). _Vite PWA_ (Version 2.0.0) [Computer software]. MIT License. https://vite-pwa-org.netlify.app
- Meta Open Source. (2026). _React_ (Version 19.3.1) [Computer software]. MIT License. https://react.dev
- Microsoft. (2025). _TypeScript_ (Version 5.9.3) [Computer software]. Apache 2.0. https://www.typescriptlang.org
- Microsoft. (2026). _Playwright_ (Version 1.66.1) [Computer software]. Apache 2.0. https://playwright.dev
- pieroxy. (2023). _lz-string_ (Version 1.5.0) [Computer software]. MIT License. https://github.com/pieroxy/lz-string
- Poimandres. (2026). _Zustand_ (Version 5.1.1) [Computer software]. MIT License. https://github.com/pmndrs/zustand
- Three.js authors. (2026). _Three.js_ (Version 0.188.0) [Computer software]. MIT License. https://threejs.org
- Vitest Team. (2026). _Vitest_ (Version 5.1.2) [Computer software]. MIT License. https://vitest.dev
- Vite Team. (2026). _Vite_ (Version 8.4.5) [Computer software]. MIT License. https://vite.dev
- Wolfe, C. (2021). _jsQR_ (Version 1.4.0) [Computer software]. Apache 2.0. https://github.com/cozmo/jsQR

**Fonts**

- IBM. (2026). _IBM Plex Sans and IBM Plex Mono_ (Fontsource Versions 5.3.1 and 5.3.2) [Typefaces]. SIL Open Font License 1.1. https://www.ibm.com/plex/
- Tribby, J. (n.d.). _Barlow Condensed_ [Typeface]. SIL Open Font License 1.1. https://github.com/jpt/barlow

**Team:** open each link before you hand this in.
