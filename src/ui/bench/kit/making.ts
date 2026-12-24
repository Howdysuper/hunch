/**
 * kit/making.ts
 * What it does: builds the parts left over: a 3D print, a spool of plastic, a stack of punched
 * cards, and the plain box.
 * Why it exists: printers and programs need parts too, and anything unknown still gets a real
 * object.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. One part is about 1.5
 * wide, stands on y = 0, and has its middle at x = 0, z = 0. To change a part, change its numbers
 * and look at it.
 */
import * as T from 'three';
import {
  ball,
  box,
  disc,
  drawing,
  glow,
  line,
  outline,
  put,
  ring,
  rod,
  rounded,
  screw,
  sheet,
  times,
} from '../shapes';
import { HALF, LED, LED_GLOW } from './details';
import type { Recipes } from './details';

export const MAKING: Recipes<'print' | 'spool' | 'card' | 'box'> = {
  print(g) {
    // The metal bed, its black top, and four feet with screws.
    put(g, box(1.5, 0.08, 1.18, 0.02), 'iron', 0, 0.09);
    put(g, sheet(rounded(1.4, 1.08, 0.05), 0.03, 0.008).rotateX(-HALF), 'black', 0, 0.145);
    times(4, (k) => {
      const [x, z] = [k % 2 ? 0.66 : -0.66, k < 2 ? 0.5 : -0.5];
      put(g, rod(0.07, 0.08, 0.07, 20), 'brass', x, 0.04, z);
      screw(g, x, 0.17, z, 0.045);
    });
    // The first layer: one long line of plastic, laid back and forth.
    const lay: [number, number, number][] = [];
    times(9, (k) => {
      const z = -0.32 + k * 0.08;
      const [a, b] = k % 2 ? [0.36, -0.36] : [-0.36, 0.36];
      lay.push([a, 0.185, z], [a * 0.5, 0.185, z], [b * 0.5, 0.185, z], [b, 0.185, z]);
    });
    drawing(g, line(0.034, ...lay), 'red');
  },
  spool(g) {
    // One side of the spool: a circle of 64 points with six round windows.
    const rim = outline(
      Array.from({ length: 64 }, (_, k): [number, number] => [
        Math.cos((k / 64) * 2 * Math.PI) * 0.6,
        Math.sin((k / 64) * 2 * Math.PI) * 0.6,
      ]),
      0.13,
    );
    times(6, (k) => {
      const a = (k / 6) * 2 * Math.PI;
      rim.holes.push(
        new T.Path().absarc(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.11, 0, 2 * Math.PI, true),
      );
    });
    // Both sides, then the red plastic wound between them.
    times(2, (k) => put(g, sheet(rim, 0.05), 'black', 0, 0.62, k ? 0.25 : -0.25));
    times(9, (k) => put(g, ring(0.42, 0.029), 'red', 0, 0.62, -0.2 + k * 0.05));
    put(g, disc(0.42, 0.42), 'red', 0, 0.62);
    // The loose end that hangs down to the bench.
    put(
      g,
      line(0.02, [0.4, 0.78, 0.1], [0.62, 0.6, 0.16], [0.7, 0.24, 0.24], [0.82, 0.03, 0.3]),
      'red',
    );
  },
  /** Code gets a body too: a stack of punched cards, the way programs used to be stored. */
  card(g) {
    // One card, with a clipped corner, stacked nine times a little unevenly.
    const card = outline([
      [-0.75, -0.4],
      [0.75, -0.4],
      [0.75, 0.4],
      [-0.6, 0.4],
      [-0.75, 0.25],
    ]);
    times(9, (k) => {
      const c = put(
        g,
        sheet(card, 0.03, 0.005).rotateX(-HALF),
        k % 3 === 1 ? 'yellow' : 'cream',
        0,
        0.02 + k * 0.038,
      );
      c.rotation.y = Math.sin(k * 2.4) * 0.035;
    });
    // Punched holes on the top card. The sums only scatter them in a fixed way.
    times(36, (k) => {
      const [col, row] = [k % 12, (k * 7) % 5];
      put(
        g,
        box(0.045, 0.012, 0.1, 0.004),
        'black',
        -0.56 + col * 0.103,
        0.342,
        -0.26 + row * 0.13,
      );
    });
    put(g, box(0.16, 0.38, 0.86, 0.02), 'rubber', 0.3, 0.18); // a band holds them together
  },
  /** Anything we do not know. Still a real object, never a blank. */
  box(g) {
    // The body, the lid and four screws.
    put(g, box(1.24, 0.62, 0.94, 0.07), 'cream', 0, 0.32);
    put(g, box(1.28, 0.1, 0.98, 0.04), 'dark', 0, 0.66);
    times(4, (k) => screw(g, k % 2 ? 0.52 : -0.52, 0.73, k < 2 ? 0.38 : -0.38, 0.05));
    // Air slots, a socket and one small light on the front.
    times(5, (k) => put(g, box(0.5, 0.025, 0.02, 0.008), 'black', -0.24, 0.2 + k * 0.055, 0.468));
    put(g, disc(0.12, 0.05), 'steel', 0.36, 0.3, 0.48);
    put(g, box(0.03, 0.13, 0.03, 0.008), 'red', 0.36, 0.34, 0.51);
    glow(g, ball(0.04), LED, LED_GLOW).position.set(0.36, 0.5, 0.47);
  },
};
