# src/ui/bench: the 3D bench

**The idea in one line:** doubt pulls the machine apart, and evidence puts it back together.

A suspect floats above its tray and leaves a bright hole in its own shape. When a check clears it, it drops in and fills the hole. When the machine works again, everything is home and the machine runs.

| File            | What it does                                                      |
| --------------- | ----------------------------------------------------------------- |
| `shapes.ts`     | Boxes, rods, rings and text, and joining many shapes into one.    |
| `paint.ts`      | The colors and surfaces, and the room that metal reflects.        |
| `kit/`          | Builds 23 kinds of parts from those shapes, grouped by job.       |
| `machines/`     | The whole machines that run when you win, one file each.          |
| `flashlight.ts` | The one machine that comes apart for real, and its beam of light. |
| `tray.ts`       | Foam with a hole in the shape of its part.                        |
| `cords.ts`      | The wires, the test points and the probe.                         |
| `room/`         | The bench, the mat, the wall, the tools and the light.            |
| `spring.ts`     | Moves one number smoothly to a new value, with no bounce.         |
| `rig.ts`        | The camera, and its way home.                                     |
| `photo.ts`      | Turns the scene into the picture you see.                         |
| `scene/`        | Puts it all together, and decides when to draw (see below).       |
| `quality.ts`    | Picks full 3D, light 3D, or flat.                                 |
| `BenchView.tsx` | Connects the bench to the game and to your hand.                  |

`src/builder/lookFor.ts` picks a shape from a name. It is in the builder folder because a shape is saved with a case.

### Inside `scene/`

| File                                    | What it does                                    |
| --------------------------------------- | ----------------------------------------------- |
| `bench.ts`                              | The class the rest of the app talks to.         |
| `layMachine.ts`                         | Puts a new machine on the bench.                |
| `parts.ts`, `flashlightParts.ts`        | How parts float, turn and get swapped.          |
| `surroundings.ts`                       | Fits the room around the diagram.               |
| `moments.ts`                            | What moves when you learn, point or check.      |
| `camera.ts`                             | Pixels to points, and where labels go.          |
| `painter.ts`, `pace.ts`, `longPhoto.ts` | Drawing quality and speed.                      |
| `heartbeat.ts`                          | One frame after another, until the bench rests. |
| `items.ts`, `timing.ts`, `types.ts`     | Shared values.                                  |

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

`src/ui/board/layout.ts` gives every part a place on the page, in pixels. `ground()` in `scene/camera.ts` aims a line from the camera through that pixel, and finds where it hits the mat. The part goes there. The flat board uses the same places, so switching between flat and 3D moves nothing.

## Looking around

The camera is on the end of a stick. `turn` and `tilt` say where the stick points, and `away` is how long it is. Each one is a spring, the same kind that moves the parts. Dragging changes where the springs want to go, so the camera never jumps.

Home is the one view where every label is on its part. When you leave home, `sayWhere()` in `scene/bench.ts` works out where each part is on the page, and the labels follow as small name tags. They keep all of their words for screen readers.

## A slow computer stays flat

The flat board is always drawn first. The 3D code is a separate file that loads afterward. Then `quality.ts` asks the browser if there is a graphics chip. If there is, it draws six frames that nobody sees, and takes the middle time.

| What it finds                            | What you get              |
| ---------------------------------------- | ------------------------- |
| 45 ms or less                            | Full 3D                   |
| More than 45 ms                          | Try again with no shadows |
| Still more than 40 ms, or no chip at all | The flat board stays      |

45 ms sounds slow. But while things move, `measure()` in `scene/pace.ts` draws fewer pixels if a computer cannot keep up, down to 55%. When they stop, it draws all of them.

If a device has no 3D at all, the flat board stays and nothing else changes. "Flat view" and "3D view" are always on the play screen, and the app remembers the choice.

**Measured on December 22, 2026,** on one laptop (Core i7-1355U, built-in Iris Xe graphics, 1366 x 768, plugged in): while turning the flashlight, robot and greenhouse, the middle frame took 16.6 ms, which is 60 a second. We have not measured it on battery, on a school laptop or on a phone.

## The long photo

A real lamp is not a point, so real shadows have soft edges. To copy that, you need the shadow from many places on the lamp. That is too slow for every frame.

But the bench rests most of the time. So when it stops, `develop()` in `scene/longPhoto.ts` takes 72 pictures. Before each one it moves the light a little, and the camera by less than a pixel. `photo.ts` keeps the average:

```
new average = old average + (new picture - old average) / count
```

Say a pixel in the edge of a shadow is lit in pictures 1 and 2, and dark in picture 3. The average goes 1, then 1 + (1 - 1) / 2 = 1, then 1 + (0 - 1) / 3 = 0.67. After 72 pictures it is as bright as the share of the lamp it can see.

## It rests

When every spring has arrived and the long photo is finished, the loop stops. After a win, the machine runs for 16 seconds first. A still picture costs no battery. `tests/e2e/bench.spec.ts` counts frames to prove it.

## Where the flat pictures come from

`scripts/make-pictures.mjs` opens `design/pictures.html`, which photographs every part, its foam and the eight covers. If you change `kit/`, `machines/` or `tray.ts`, run `npm run dev -- --port 5180`, and then `npm run pictures`.

## Try it

- In `kit/electrics.ts`, change the color of `battery`. Save, and look at the robot.
- In `scene/timing.ts`, change `settle` in `TIMING` to 2. What does it do to the feeling?
- In `spring.ts`, change `2 * this.w * this.v` to `0.4 * this.w * this.v`. Then run `npm test`. Which test fails, and why?
