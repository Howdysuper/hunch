# src/ui/bench: the 3D bench

**The idea in one line:** doubt pulls the machine apart, and evidence puts it back together.

A suspect floats above its tray and leaves an empty hole in its own shape. When a check clears it, it drops in and fills the hole. When the machine works again, everything is home and the machine runs.

| File            | What it does                                                  |
| --------------- | ------------------------------------------------------------- |
| `kit.ts`        | Builds 23 kinds of parts from boxes, rods and rings.          |
| `flashlight.ts` | The one machine we modeled by hand, and its beam of light.    |
| `spring.ts`     | Moves one number smoothly to a new value, with no bounce.     |
| `scene.ts`      | The camera, light, mat, trays, wires and probe.               |
| `quality.ts`    | Draws ten test frames, then picks full 3D, light 3D, or flat. |
| `BenchView.tsx` | Connects the bench to the game.                               |

`src/builder/lookFor.ts` picks a shape from a name. It is in the builder folder because a shape is saved with a case.

## The bench never decides anything

React and the engine know what is true. The bench only draws it. Every label and button is a normal part of the page, on top of the picture. That is why the keyboard and screen readers work the same with or without 3D. The picture itself is hidden from screen readers, because it would only repeat the words.

## The most important line

```ts
item.lift.go(doubt, wait);
```

`doubt` is 1 if the part is a suspect and 0 if not. `lift` is a spring. At 1 the part floats, and at 0 it sits in its tray. Every suspect gets the same 1, so they all float at the same height. If the likely ones floated higher, the picture would give away the answer.

## How the spring works, with numbers

Think of a door with a closer. It is pulled toward shut. The faster it moves, the harder the closer pushes back.

```ts
const pull = this.w * this.w * (this.to - this.x) - 2 * this.w * this.v;
this.v += pull * dt;
this.x += this.v * dt;
```

Say `w` is 10, the part is at 1, it should be at 0, and it is not moving yet. One step is 0.02 seconds.

1. `pull` is 10 x 10 x (0 - 1) - 2 x 10 x 0 = -100.
2. `v` becomes 0 - 100 x 0.02 = -2.
3. `x` becomes 1 - 2 x 0.02 = 0.96.

Next step: `pull` is 100 x (-0.96) - 20 x (-2) = -96 + 40 = -56. The pull is already weaker, because the part is moving. The number 2 in `2 * w * v` is what stops it from bouncing. With a smaller number it would swing past and come back.

The time step can never be below zero. A browser's clock can seem to run backward on the first frame, and then parts would fly the wrong way.

## How a 3D part ends up exactly above its label

`src/ui/board/layout.ts` gives every part a place on the page, in pixels. `ground()` in `scene.ts` aims a line from the camera through that pixel, and finds where it hits the mat. The part goes there. The flat board uses the same places, so switching between flat and 3D moves nothing.

## A slow computer stays flat

The flat board is always drawn first. The 3D code is a separate file that loads afterward. Then `quality.ts` draws ten frames that nobody sees, and takes the middle time.

| Middle time           | What you get                               |
| --------------------- | ------------------------------------------ |
| 20 ms or less         | Full 3D                                    |
| More than 20 ms       | Try again with no shadows and fewer pixels |
| Still more than 35 ms | The flat board stays                       |

If a device has no 3D at all, the flat board stays and nothing else changes. "Flat view" and "3D view" are always on the play screen, and the app remembers the choice.

**Measured on December 22, 2026,** on one laptop (Core i7-1355U, built-in Iris Xe graphics, 1366 x 768): a test frame took 12 to 17 ms on the flashlight, robot and greenhouse, so they ran in full 3D. While parts moved, a new frame came every 16.6 ms, which is 60 a second. We have not measured it on a school laptop or a phone.

## It rests

When every spring has arrived, the loop stops. A still picture costs no battery. `tests/e2e/bench.spec.ts` counts frames to prove it.

## Where the flat pictures come from

`scripts/make-pictures.mjs` opens `design/pictures.html`, which photographs every part in the kit. If you change `kit.ts`, run it again.

## Try it

- In `kit.ts`, change the color of `battery`. Save, and look at the robot.
- In `scene.ts`, change `settle` in `TIMING` to 2. What does it do to the feeling?
- In `spring.ts`, change `2 * this.w * this.v` to `0.4 * this.w * this.v`. Then run `npm test`. Which test fails, and why?
