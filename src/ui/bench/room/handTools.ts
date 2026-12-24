/**
 * room/handTools.ts
 * What it does: builds the hand tools: screwdriver, wrench, hammer and pliers.
 * Why it exists: they hang on the wall and lie on the bench, so the room looks like a repair shop.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you, in bench units. Each tool
 * stands upright, with its middle near y = 0; the screwdriver stands on its tip.
 */
import * as T from 'three';
import type { Paint } from '../paint';
import { bar, box, disc, line, outline, put, ring, rod, sheet, times, turned } from '../shapes';

/** A screwdriver standing on its tip, about 2.6 tall. */
export function screwdriver(g: T.Object3D, color: Paint): void {
  put(
    g,
    // The handle, drawn as [radius, height] and listed from the top down.
    turned(
      [
        [0, 2.6],
        [0.1, 2.58],
        [0.17, 2.5],
        [0.2, 2.2],
        [0.15, 1.9],
        [0.18, 1.62],
        [0.12, 1.5],
        [0.09, 1.46],
      ].reverse() as [number, number][],
    ),
    color,
  );
  // Eight black grip strips, then the steel shaft and flat tip.
  times(8, (k) => {
    const a = (k / 8) * 2 * Math.PI;
    put(g, box(0.05, 0.62, 0.05, 0.02), 'black', Math.cos(a) * 0.165, 2.12, Math.sin(a) * 0.165);
  });
  put(g, rod(0.045, 1.4, 0.045, 20), 'chrome', 0, 0.78);
  put(g, box(0.12, 0.16, 0.035, 0.01), 'steel', 0, 0.08);
}

// The outline of an open-end wrench, as [x, y] points going round it.
const WRENCH = outline([
  [-0.12, -1.1],
  [0.12, -1.1],
  [0.11, 0.9],
  [0.3, 1.12],
  [0.32, 1.42],
  [0.14, 1.66],
  [0.12, 1.36],
  [-0.12, 1.3],
  [-0.18, 1.6],
  [-0.32, 1.36],
  [-0.28, 1.08],
  [-0.11, 0.9],
]);
export function wrench(g: T.Object3D): void {
  put(g, sheet(WRENCH, 0.12, 0.03), 'chrome');
  put(g, ring(0.24, 0.1), 'chrome', 0, -1.3);
}

export function hammer(g: T.Object3D): void {
  // The wooden handle and red grip, then the head: face, neck and claw.
  put(g, box(0.2, 2.6, 0.16, 0.07), 'walnut', 0, 0);
  put(g, box(0.24, 0.9, 0.2, 0.08), 'red', 0, -0.9);
  put(g, bar(0.2, 0.56), 'iron', -0.28, 1.25);
  put(g, bar(0.24, 0.16), 'steel', -0.6, 1.25);
  put(
    g,
    sheet(
      outline([
        [0, -0.16],
        [0.7, -0.26],
        [0.74, -0.18],
        [0.2, 0.18],
        [0, 0.18],
      ]),
      0.2,
      0.03,
    ),
    'iron',
    0,
    1.25,
  );
}

export function pliers(g: T.Object3D): void {
  // Two mirrored halves, a jaw above and a teal grip below, joined by one pin.
  for (const side of [-1, 1]) {
    const half = outline([
      [0, 0.2],
      [side * 0.2, 0.1],
      [side * 0.16, 0.55],
      [side * 0.05, 1.05],
      [side * 0.01, 1.05],
    ]);
    put(g, sheet(half, 0.16, 0.02), 'steel');
    put(
      g,
      line(
        0.09,
        [side * 0.05, 0.05, 0],
        [-side * 0.28, -0.4, 0],
        [-side * 0.34, -1, 0],
        [-side * 0.24, -1.4, 0],
      ),
      'teal',
    );
  }
  put(g, disc(0.16, 0.2), 'iron', 0, 0.12);
}
