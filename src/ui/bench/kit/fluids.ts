/**
 * kit/fluids.ts
 * What it does: builds the parts for water and heat: tank, hose, spray nozzle and hot plate.
 * Why it exists: gardens and kitchen machines need parts that hold, carry, spray or heat.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. One part is about 1.5
 * wide, stands on y = 0, and has its middle at x = 0, z = 0. To change a part, change its numbers
 * and look at it.
 */
import * as T from 'three';
import { bar, box, drawing, GLASS, glow, line, loop, put, rod, times, turned } from '../shapes';
import { HALF, coil, knob } from './details';
import type { Recipes } from './details';

/** Brighter than a small light, so the rings read as hot. */
const HEAT_GLOW = 7;

export const FLUIDS: Recipes<'tank' | 'hose' | 'nozzle' | 'plate'> = {
  tank(g) {
    put(
      g,
      // The water, then the glass wall round it. Both are [radius, height].
      turned([
        [0, 0.1],
        [0.43, 0.1],
        [0.45, 0.13],
        [0.45, 0.74],
        [0, 0.745],
      ]),
      'water',
    );
    put(
      g,
      turned([
        [0.5, 0.06],
        [0.5, 1.02],
        [0.47, 1.06],
      ]),
      GLASS,
    );
    // The steel base and lid, and the red filler cap.
    times(2, (k) => put(g, rod(0.55, 0.1), 'steel', 0, k ? 1.09 : 0.05));
    put(g, rod(0.2, 0.1, 0.18, 24), 'red', 0, 1.18);
    // Four posts with nuts, and the brass tap.
    times(4, (k) => {
      const a = (k + 0.5) * HALF;
      put(g, rod(0.028, 1, 0.028, 16), 'chrome', Math.cos(a) * 0.51, 0.56, Math.sin(a) * 0.51);
      put(g, rod(0.06, 0.05, 0.06, 6), 'brass', Math.cos(a) * 0.51, 1.16, Math.sin(a) * 0.51);
    });
    put(g, bar(0.09, 0.22), 'brass', 0.56, 0.2);
  },
  hose(g) {
    // The coiled hose, with a brass fitting on each end.
    coil(g, 0.088, 3, 0.45, 'leaf');
    for (const side of [-1, 1] as const) {
      put(g, bar(0.13, 0.12, 0.13, 6), 'brass', side * 0.62, 0.13, 0.5);
      put(g, bar(0.115, 0.16), 'brass', side * 0.74, 0.13, 0.5);
    }
  },
  nozzle(g) {
    put(
      g,
      // The brass body, drawn as [radius, place along its length] and then laid on its side.
      turned([
        [0.1, -0.72],
        [0.27, -0.7],
        [0.28, -0.52],
        [0.2, -0.46],
        [0.18, -0.3],
        [0.24, -0.2],
        [0.25, 0.06],
        [0.19, 0.16],
        [0.12, 0.4],
        [0.1, 0.62],
        [0.13, 0.66],
        [0.13, 0.72],
        [0.05, 0.73],
      ]).rotateZ(-HALF),
      'brass',
      0,
      0.32,
    );
    // Eighteen grip ridges at the back, and a red ring.
    times(18, (k) => {
      const a = (k / 18) * 2 * Math.PI;
      put(
        g,
        box(0.17, 0.035, 0.035, 0.01),
        'rubber',
        -0.61,
        0.32 + Math.cos(a) * 0.28,
        Math.sin(a) * 0.28,
      );
    });
    put(g, bar(0.255, 0.05), 'red', -0.07, 0.32);
    // Seven thin streams of water that fan out and fall when the machine works.
    const spray = new T.Group();
    times(7, (k) => {
      const a = (k / 7) * 2 * Math.PI;
      const [y, z] = [Math.cos(a), Math.sin(a)];
      drawing(
        spray,
        line(
          0.012,
          [0.74, 0.32, 0],
          [1, 0.32 + y * 0.07, z * 0.07],
          [1.3, 0.24 + y * 0.2, z * 0.2],
        ),
        'water',
      );
    });
    g.add(spray);
  },
  plate(g) {
    // The body, the round plate and the heating rings.
    put(g, box(1.5, 0.22, 1.16, 0.09), 'dark', 0, 0.11);
    put(g, rod(0.53, 0.04), 'chrome', 0, 0.235);
    put(g, rod(0.49, 0.05), 'black', 0, 0.25);
    times(4, (k) =>
      glow(g, loop(0.1 + k * 0.105, 0.022), 0xff5a1f, HEAT_GLOW).position.set(0, 0.275, 0),
    );
    // The heat dial.
    knob(g, 'steel', 0.09, 0.06).position.set(0.62, 0.22, 0.42);
    // Three wavy lines of heat that draw themselves upward.
    const curl = (x: number, z: number, turn: number): [number, number, number][] =>
      Array.from({ length: 20 }, (_, k) => [
        x + Math.sin(k / 3 + turn) * 0.075,
        0.34 + k * 0.045,
        z,
      ]);
    times(3, (k) =>
      drawing(g, line(0.02, ...curl(-0.2 + k * 0.2, k === 1 ? 0.1 : -0.1, k * 2)), 'white'),
    );
  },
};
