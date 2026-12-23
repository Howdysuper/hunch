# src/ui: the screens

| Folder or file                       | What it does                                                           |
| ------------------------------------ | ---------------------------------------------------------------------- |
| `router.ts`                          | Picks the screen from the part of the address after the `#`.           |
| `store.ts`                           | Holds the round being played.                                          |
| `draftStore.ts`                      | Holds the machine being built.                                         |
| `hooks.ts`                           | Small helpers: element width, saved data, and questions to the engine. |
| `tokens.css`                         | Every color, size and space, in one place.                             |
| `board/`                             | The diagram, and the same thing as a list for screen readers.          |
| `screens/`                           | One file per screen.                                                   |
| `build/`, `class/`, `how/`, `parts/` | Pieces those screens use.                                              |

## How the diagram draws itself

`board/layout.ts` is plain arithmetic. It counts how many steps each part is from the source. That gives its column. If the line is too long for the screen, it folds back, like a snake. A branch gets its own row. The boxes are real buttons, so the keyboard and screen readers work without extra code. Only the wires are a drawing.

## Rules we follow

- **Never color alone.** A cleared part turns green, gets a line through it, gets a dashed edge, and says "cleared".
- **The keyboard can do everything.** `tests/e2e/play.spec.ts` plays a whole game with no mouse.
- **It fits small screens and 200% zoom.** `tests/e2e/quality.spec.ts` checks three widths.
- **It respects "reduce motion".** The settings are at the bottom of `tokens.css`.

`src/App.tsx` puts the menu around the current screen. `src/main.tsx` starts everything and turns on offline use.
