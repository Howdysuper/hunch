/**
 * room/deskThings.ts
 * What it does: builds the things that lie around a bench: a mug, a roll of tape, a dish of screws
 * and a multimeter.
 * Why it exists: an empty bench looks fake. The multimeter is also the tool that every check in
 * the game stands for.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you, in bench units. Each thing
 * stands on y = 0, around x = 0, z = 0.
 */
import * as T from 'three';
import { dice, printed, WORDS_FONT } from '../paint';
import type { Paint } from '../paint';
import { bar, box, line, loop, put, rod, times, turned } from '../shapes';
import { knob } from '../kit';

const HALF = Math.PI / 2;

export function mug(g: T.Object3D): void {
  put(
    g,
    // The cup, drawn as [radius, height]: up the outside, over the rim, down the inside.
    turned([
      [0, 0],
      [0.5, 0],
      [0.56, 0.06],
      [0.58, 1.16],
      [0.55, 1.2],
      [0.51, 1.16],
      [0.5, 0.12],
      [0, 0.1],
    ]),
    'cream',
  );
  put(
    g,
    // The coffee surface.
    turned([
      [0, 0.94],
      [0.505, 0.94],
    ]),
    new T.MeshPhysicalMaterial({ name: 'coffee', color: 0x2a1006, roughness: 0.06 }),
  );
  // The red band and the handle.
  put(g, rod(0.584, 0.16, 0.586), 'red', 0, 0.34);
  put(
    g,
    line(0.075, [0.55, 0.98, 0], [0.9, 0.96, 0], [0.98, 0.6, 0], [0.84, 0.3, 0], [0.55, 0.26, 0]),
    'cream',
  );
}

/** A roll of tape. */
export function tape(g: T.Object3D, color: Paint): void {
  put(
    g,
    turned([
      [0.34, 0],
      [0.6, 0],
      [0.6, 0],
      [0.6, 0.3],
      [0.6, 0.3],
      [0.34, 0.3],
      [0.34, 0.3],
      [0.34, 0],
    ]),
    color,
  );
  put(
    g,
    turned([
      [0.33, 0.3],
      [0.33, 0],
    ]),
    'walnut',
  );
}

/** A small steel dish of screws. */
export function dish(g: T.Object3D): void {
  put(
    g,
    turned([
      [0, 0.03],
      [0.72, 0.03],
      [0.84, 0.2],
      [0.88, 0.2],
      [0.76, 0],
      [0, 0],
    ]),
    'steel',
  );
  // Sixteen loose screws, dropped at the same random places every time.
  const next = dice(17);
  times(16, (k) => {
    const s = new T.Group();
    put(s, bar(0.035, 0.24, 0.02, 12), k % 3 ? 'brass' : 'steel');
    put(s, bar(0.075, 0.04, 0.05, 16), k % 3 ? 'brass' : 'steel', -0.13);
    const [r, a] = [Math.sqrt(next()) * 0.55, next() * 6.3];
    s.position.set(Math.cos(a) * r, 0.09 + next() * 0.07, Math.sin(a) * r);
    s.rotation.set(next() * 3, next() * 6, (next() - 0.5) * 0.7);
    g.add(s);
  });
}

/** A multimeter: the tool that every check in the game stands for. */
export function meter(g: T.Object3D): void {
  // The yellow body and dark face.
  put(g, box(1.7, 0.42, 3.1, 0.2), 'yellow', 0, 0.21);
  put(g, box(1.42, 0.06, 2.8, 0.12), 'dark', 0, 0.43);
  // The little display. These numbers are pixels on its picture.
  const lcd = printed(
    420,
    180,
    (c, w, h) => {
      c.fillStyle = '#b9c9ac';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#16211f';
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      c.font = `700 130px ${WORDS_FONT}`;
      c.fillText('0.00', w * 0.82, h * 0.55);
      c.font = `600 48px ${WORDS_FONT}`;
      c.fillText('V', w * 0.94, h * 0.72);
    },
    0.12,
  );
  put(g, new T.PlaneGeometry(1.16, 0.5).rotateX(-HALF), lcd, 0, 0.465, -0.92);
  // The dial, its white pointer and the nine marks round it. k = 3 is the red one.
  const dial = knob(g, 'black', 0.4, 0.14, 30);
  dial.position.set(0, 0.45, 0.16);
  dial.rotation.y = -0.6;
  put(dial, box(0.07, 0.03, 0.34, 0.01), 'white', 0, 0.165, -0.14);
  times(9, (k) => {
    const a = -2.2 + k * 0.55;
    const tick = put(
      g,
      box(0.03, 0.01, 0.1, 0.003),
      k === 3 ? 'red' : 'white',
      Math.sin(a) * 0.55,
      0.465,
      0.16 - Math.cos(a) * 0.55,
    );
    tick.rotation.y = -a;
  });
  // Three sockets, then the red and black leads trailing across the bench.
  times(3, (k) => {
    put(g, loop(0.1, 0.03), k === 1 ? 'black' : 'red', -0.42 + k * 0.42, 0.46, 1.08);
    put(g, rod(0.07, 0.02, 0.07, 20), 'black', -0.42 + k * 0.42, 0.462, 1.08);
  });
  put(
    g,
    line(
      0.045,
      [0.42, 0.55, 1.08],
      [0.5, 0.6, 1.5],
      [1.3, 0.05, 2],
      [1.7, 0.05, 1],
      [1.25, 0.05, 0.2],
    ),
    'red',
  );
  put(
    g,
    line(
      0.045,
      [0, 0.55, 1.08],
      [-0.1, 0.6, 1.6],
      [-1.1, 0.05, 2],
      [-1.5, 0.05, 1],
      [-1.2, 0.05, 0.4],
    ),
    'black',
  );
}
