/**
 * kit/electronics.ts
 * What it does: builds the parts that think, sense, show or sound: robot hub, circuit board,
 * sensor, screen and speaker.
 * Why it exists: computers and robots need parts that do not look like plain boxes.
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
  turned,
} from '../shapes';
import { HALF, LED, LED_GLOW, sticker, chip } from './details';
import type { Recipes } from './details';

/** How brightly things shine while the machine works. The screen stays low, so it can be read. */
const POWER_GLOW = 6;
const BARS_GLOW = 4;
const SCREEN_GLOW = 1.6;
const TEXT_GLOW = 1.5;
/** How wide each line of words on the small screen is. */
const LINES = [0.7, 0.95, 0.82, 0.5];

export const ELECTRONICS: Recipes<'hub' | 'board' | 'sensor' | 'screen' | 'speaker'> = {
  hub(g) {
    // The case, its black lid and a row of cooling slots.
    put(g, box(1.52, 0.4, 1.06, 0.07), 'dark', 0, 0.21);
    put(g, sheet(rounded(1.34, 0.88, 0.1), 0.04).rotateX(-HALF), 'black', 0, 0.42);
    times(8, (k) => put(g, box(0.035, 0.03, 0.34, 0.01), 'dark', 0.14 + k * 0.07, 0.445, -0.14));
    // Five sockets along the front, each with a brass contact.
    times(5, (k) => {
      const x = -0.54 + k * 0.27;
      put(g, box(0.2, 0.17, 0.05, 0.015), 'steel', x, 0.2, 0.525);
      put(g, box(0.15, 0.11, 0.05, 0.01), 'black', x, 0.2, 0.536);
      put(g, box(0.09, 0.02, 0.04, 0.004), 'brass', x, 0.16, 0.545);
    });
    // Three small lights, a name sticker and four screws.
    times(3, (k) => glow(g, ball(0.045), LED, LED_GLOW).position.set(-0.5 + k * 0.15, 0.45, 0.22));
    sticker(g, 'HUB', [0.36, 0.18], [-0.35, 0.443, -0.18], ['#2c3236', '#eee6d3']);
    times(4, (k) => screw(g, k % 2 ? 0.6 : -0.6, 0.45, k < 2 ? 0.37 : -0.37, 0.035));
  },
  board(g) {
    // The green board on four brass feet, with a screw in each corner.
    put(g, sheet(rounded(1.52, 1.06, 0.06), 0.07, 0.01).rotateX(-HALF), 'green', 0, 0.14);
    times(4, (k) => {
      const [x, z] = [k % 2 ? 0.67 : -0.67, k < 2 ? 0.44 : -0.44];
      put(g, rod(0.06, 0.1, 0.06, 6), 'brass', x, 0.05, z);
      screw(g, x, 0.2, z, 0.05);
    });
    // Two chips, a metal socket and three blue capacitors.
    chip(g, -0.12, 0.17, 0.02, 0.5, 0.42);
    chip(g, 0.36, 0.17, -0.3, 0.3, 0.2);
    put(g, box(0.34, 0.2, 0.3, 0.02), 'steel', 0.6, 0.27, 0.16);
    put(g, box(0.02, 0.1, 0.2, 0.004), 'black', 0.775, 0.27, 0.16);
    times(3, (k) => {
      const z = -0.26 + k * 0.24;
      put(g, rod(0.09, 0.24, 0.09, 32), 'blue', -0.55, 0.3, z);
      put(g, rod(0.075, 0.012, 0.075, 32), 'steel', -0.55, 0.424, z);
    });
    // Nine tiny resistors, then seven gold contact strips.
    times(9, (k) => {
      const [x, z] = [-0.36 + (k % 5) * 0.13, k < 5 ? 0.36 : -0.36];
      put(g, box(0.07, 0.035, 0.04, 0.006), k % 2 ? 'walnut' : 'black', x, 0.19, z);
      put(g, box(0.085, 0.03, 0.042, 0.004), 'steel', x, 0.187, z);
    });
    times(7, (k) => {
      const z = -0.03 + k * 0.045;
      put(g, box(0.18, 0.006, 0.013, 0.002), 'brass', 0.25, 0.178, z);
    });
    // The power light.
    glow(g, box(0.09, 0.05, 0.07, 0.01), LED, POWER_GLOW).position.set(0.36, 0.2, 0.4);
  },
  sensor(g) {
    // The two metal prongs that go into soil or water.
    times(2, (k) => {
      const prong = outline([
        [-0.07, 0.5],
        [-0.07, 0.08],
        [0, 0],
        [0.07, 0.08],
        [0.07, 0.5],
      ]);
      put(g, sheet(prong, 0.04, 0.01), 'chrome', k ? 0.15 : -0.15, 0);
      put(g, box(0.05, 0.36, 0.045, 0.01), 'brass', k ? 0.15 : -0.15, 0.3);
    });
    // The white head with its dark window.
    put(g, box(0.76, 0.44, 0.36, 0.07), 'white', 0, 0.74);
    put(g, box(0.46, 0.25, 0.03, 0.02), 'black', -0.07, 0.76, 0.18);
    // Four reading bars of different heights. Each number is a share of full height.
    const bars = [0.35, 0.6, 0.85, 0.6];
    bars.forEach((tall, k) =>
      glow(g, box(0.055, 0.17 * tall, 0.015, 0.004), 0x9fe8ff, BARS_GLOW).position.set(
        -0.2 + k * 0.09,
        0.68 + 0.085 * tall,
        0.198,
      ),
    );
    glow(g, ball(0.035), LED, POWER_GLOW).position.set(0.27, 0.86, 0.18);
    // The cable gland on top and the start of its cable.
    put(g, rod(0.07, 0.12), 'black', 0.2, 1);
    put(g, line(0.035, [0.2, 1.02, 0], [0.24, 1.14, -0.04], [0.42, 1.12, -0.2]), 'rubber');
  },
  screen(g) {
    // The base of a small laptop: 33 keys in 3 rows, and a touch pad.
    put(g, sheet(rounded(1.5, 0.98, 0.08), 0.09).rotateX(-HALF), 'steel', 0, 0.05, 0.14);
    times(33, (k) => {
      const [col, row] = [k % 11, Math.floor(k / 11)];
      put(
        g,
        box(0.098, 0.03, 0.098, 0.012),
        'black',
        -0.575 + col * 0.115,
        0.1,
        -0.1 + row * 0.115,
      );
    });
    put(g, sheet(rounded(0.42, 0.26, 0.03), 0.012, 0.004).rotateX(-HALF), 'iron', 0, 0.1, 0.44);
    // The lid, leaning back, with a blue screen and four lines of "words".
    const lid = new T.Group();
    lid.position.set(0, 0.09, -0.33);
    lid.rotation.x = -0.3;
    put(lid, sheet(rounded(1.5, 0.98, 0.07), 0.05), 'steel', 0, 0.5);
    put(lid, sheet(rounded(1.42, 0.9, 0.04), 0.012, 0.004), 'black', 0, 0.5, 0.028);
    glow(lid, new T.PlaneGeometry(1.32, 0.78), 0x2f6fb4, SCREEN_GLOW).position.set(0, 0.5, 0.037);
    times(4, (k) =>
      glow(lid, box(LINES[k] ?? 0.5, 0.05, 0.004, 0.002), 0xeaf5ff, TEXT_GLOW).position.set(
        -0.55 + (LINES[k] ?? 0.5) / 2,
        0.74 - k * 0.12,
        0.041,
      ),
    );
    g.add(lid);
  },
  speaker(g) {
    // The wooden cabinet and its black front.
    put(g, box(0.94, 1.26, 0.62, 0.05), 'walnut', 0, 0.63);
    put(g, sheet(rounded(0.84, 1.16, 0.04), 0.03, 0.01), 'black', 0, 0.63, 0.32);
    // Two cones. Each pair is [height on the front, radius]: a big one for low notes, a small one for high.
    for (const [y, r] of [
      [0.42, 0.31],
      [0.96, 0.15],
    ] as const) {
      put(g, ring(r, 0.03), 'chrome', 0, y, 0.34);
      put(
        g,
        turned([
          [r * 0.3, 0],
          [r * 0.95, 0.13],
        ]).rotateX(HALF),
        'iron',
        0,
        y,
        0.24,
      );
      put(g, ring(r * 0.86, 0.035), 'rubber', 0, y, 0.345);
      put(g, ball(r * 0.34), 'dark', 0, y, 0.27);
    }
    times(4, (k) =>
      // Four screws in the corners.
      put(g, disc(0.025, 0.02, 6), 'steel', k % 2 ? 0.37 : -0.37, k < 2 ? 1.16 : 0.1, 0.34),
    );
  },
};
