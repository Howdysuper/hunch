/**
 * kit/details.ts
 * What it does: the small things stuck onto many parts: stickers, chips, plugs, coils and knobs.
 * Also the few values that all recipes share.
 * Why it exists: these show up again and again, so they are made in one place.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. One part is about 1.5
 * wide, stands on y = 0, and has its middle at x = 0, z = 0. To change a part, change its numbers
 * and look at it.
 */
import * as T from 'three';
import { printed, WORDS_FONT } from '../paint';
import type { Paint } from '../paint';
import { box, gear, line, put, rod, times } from '../shapes';
import type { Look } from '../../../builder/lookFor';

export const HALF = Math.PI / 2;
/** The green of a small "power is on" light. */
export const LED = 0x58e39a;
/** How brightly a small light shines while the machine works. 1 is barely lit. */
export const LED_GLOW = 5;

/** How sharp the words on a sticker are: pixels of picture for each unit of bench. */
const STICKER_PIXELS = 220;

/** How many points draw one turn of a coil. Fewer would look like a polygon. */
const COIL_POINTS = 14;

/** The shape of every recipe: it fills an empty group with one part. */
export type Recipes<K extends Look> = Record<K, (g: T.Group) => void>;

/** A sticker lying on top of something. */
export function sticker(
  g: T.Object3D,
  words: string,
  [w, d]: [number, number],
  [x, y, z]: [number, number, number],
  colors: [string, string] = ['#f2b211', '#16211f'],
): T.Mesh {
  const skin = printed(
    Math.round(w * STICKER_PIXELS),
    Math.round(d * STICKER_PIXELS),
    (c, pw, ph) => {
      [c.fillStyle] = colors;
      c.fillRect(0, 0, pw, ph);
      [, c.fillStyle] = colors;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      // Start with big letters, then shrink them until the words fit inside the sticker.
      let size = ph * 0.72;
      do c.font = `700 ${(size *= 0.94)}px ${WORDS_FONT}`;
      while (c.measureText(words).width > pw * 0.88);
      c.fillText(words, pw / 2, ph * 0.54);
    },
  );
  return put(g, new T.PlaneGeometry(w, d).rotateX(-HALF), skin, x, y, z);
}

/** A black chip with silver legs. */
export function chip(g: T.Object3D, x: number, y: number, z: number, w: number, d: number): void {
  put(g, box(w, 0.09, d, 0.015), 'black', x, y + 0.05, z);
  // One silver leg every 0.075 units, on both long sides.
  const legs = Math.round(w / 0.075);
  times(legs * 2, (k) => {
    const side = k % 2 ? 1 : -1;
    const at = x - w / 2 + ((Math.floor(k / 2) + 0.5) * w) / legs;
    put(g, box(0.028, 0.05, 0.06, 0.005), 'steel', at, y + 0.02, z + side * (d / 2 + 0.02));
  });
  // The dot in one corner, which shows which way round the chip goes.
  put(g, rod(0.022, 0.01, 0.022, 16), 'iron', x - w / 2 + 0.06, y + 0.097, z + d / 2 - 0.06);
}

/** A cable end: a molded plug with ridges, and metal at the tip. It points along x. */
export function plug(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  side: 1 | -1,
  look: Paint,
): void {
  put(g, box(0.3, 0.2, 0.26, 0.04), look, x, y, z);
  times(3, (k) => put(g, box(0.025, 0.215, 0.275, 0.01), 'black', x - 0.07 + k * 0.07, y, z));
  put(g, box(0.16, 0.12, 0.17, 0.015), 'steel', x + side * 0.2, y, z);
}

/** A flat coil of cable, wound round and round, with two ends that come out to the sides. */
export function coil(g: T.Object3D, thick: number, turns: number, r: number, look: Paint): void {
  // The path of the cable: in from the left end, round and round, out to the right end.
  const at: [number, number, number][] = [[-0.62, thick, 0.5]];
  const steps = turns * COIL_POINTS;
  for (let k = 0; k <= steps; k++) {
    const a = HALF + (k / COIL_POINTS) * 2 * Math.PI;
    const wobble = r + Math.sin(k * 1.7) * thick * 0.25;
    at.push([
      Math.cos(a) * wobble,
      thick + (k / steps) * turns * thick * 1.7,
      Math.sin(a) * wobble,
    ]);
  }
  at.push([0.3, thick * 2.4, 0.5], [0.62, thick, 0.5]);
  put(g, line(thick, ...at), look);
}

/** A round dial or cap with ridges around its edge. */
export function knob(g: T.Object3D, look: Paint, r: number, tall: number, sides = 24): T.Group {
  const k = new T.Group();
  put(k, gear(r, sides, tall, 0).rotateX(-HALF), look, 0, tall / 2);
  put(k, rod(r * 0.8, 0.03), look, 0, tall + 0.01);
  g.add(k);
  return k;
}
