/**
 * kit/electrics.ts
 * What it does: builds the parts that carry power: battery, switch, cable, light bulb, fuse and
 * wall outlet.
 * Why it exists: these are the parts that simple electric machines are made of.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. One part is about 1.5
 * wide, stands on y = 0, and has its middle at x = 0, z = 0. To change a part, change its numbers
 * and look at it.
 */
import * as T from 'three';
import {
  bar,
  box,
  disc,
  GLASS,
  glow,
  line,
  put,
  ring,
  rod,
  rounded,
  screw,
  sheet,
  times,
  turned,
} from '../shapes';
import { HALF, sticker, plug, coil } from './details';
import type { Recipes } from './details';

/** A bulb's thread is white hot, far brighter than the small lights, so it spills a soft halo. */
const FILAMENT_GLOW = 60;

export const ELECTRICS: Recipes<'battery' | 'switch' | 'cable' | 'bulb' | 'fuse' | 'outlet'> = {
  battery(g) {
    // The black case, its darker top and the yellow band.
    put(g, box(1.42, 0.62, 0.84, 0.06), 'black', 0, 0.32);
    put(g, box(1.46, 0.16, 0.88, 0.05), 'dark', 0, 0.68);
    put(g, box(1.435, 0.24, 0.855, 0.03), 'yellow', 0, 0.3);
    // Six vent caps.
    times(6, (k) => put(g, rod(0.055, 0.03, 0.05, 24), 'black', -0.3 + k * 0.12, 0.77, 0.24));
    // The two posts, red and black, each with a plus or minus mark.
    times(2, (k) => {
      const x = k ? 0.48 : -0.48;
      put(g, rod(0.17, 0.05), k ? 'black' : 'red', x, 0.78, -0.12);
      put(g, rod(0.075, 0.2, 0.07, 28), k ? 'steel' : 'brass', x, 0.88, -0.12);
      put(g, rod(0.12, 0.07, 0.12, 6), k ? 'steel' : 'brass', x, 0.85, -0.12);
      put(g, box(0.15, 0.012, 0.035, 0.004), 'white', x, 0.765, 0.16);
      if (!k) put(g, box(0.035, 0.012, 0.15, 0.004), 'white', x, 0.765, 0.16);
    });
    // The name, stood up on the front face.
    const front = sticker(g, 'BATTERY', [0.7, 0.18], [0, 0.3, 0.4285]);
    front.rotation.x = HALF;
  },
  switch(g) {
    // The base, the steel face and the dark well.
    put(g, box(1.2, 0.34, 0.86, 0.06), 'dark', 0, 0.17);
    put(g, sheet(rounded(1.08, 0.74, 0.08), 0.05).rotateX(-HALF), 'steel', 0, 0.36);
    put(g, box(0.72, 0.1, 0.5, 0.04), 'black', 0, 0.4);
    // The red rocker, tipped to one side, with its "1" and "0" marks.
    const rocker = new T.Group();
    rocker.position.set(0, 0.45, 0);
    rocker.rotation.z = 0.2;
    put(rocker, box(0.62, 0.2, 0.4, 0.05), 'red');
    put(rocker, box(0.035, 0.012, 0.18, 0.005), 'white', 0.18, 0.1);
    put(rocker, ring(0.07, 0.014).rotateX(HALF), 'white', -0.18, 0.1);
    g.add(rocker);
    // A terminal on each side and four screws.
    times(2, (k) => {
      const x = k ? 0.66 : -0.66;
      put(g, box(0.22, 0.04, 0.2, 0.01), 'brass', x, 0.16);
      put(g, rod(0.065, 0.06, 0.06, 24), 'steel', x, 0.2);
      screw(g, k ? 0.46 : -0.46, 0.4, 0.29, 0.045);
      screw(g, k ? 0.46 : -0.46, 0.4, -0.29, 0.045);
    });
  },
  cable(g) {
    // The coil, then a plug on each end.
    coil(g, 0.062, 4, 0.42, 'red');
    plug(g, -0.72, 0.13, 0.5, -1, 'cream');
    plug(g, 0.72, 0.13, 0.5, 1, 'cream');
    put(g, box(0.13, 0.5, 0.1, 0.03), 'black', -0.42, 0.24); // the strap that holds the coil
  },
  bulb(g) {
    put(
      g,
      turned([
        [0, 0],
        [0.09, 0],
        [0.1, 0.05],
        [0.19, 0.09],
        ...Array.from({ length: 25 }, (_, k): [number, number] => [
          0.195 + Math.sin(k * 1.55) * 0.012,
          0.1 + k * 0.0105,
        ]),
        [0.2, 0.37],
        [0.17, 0.4],
        [0, 0.4],
      ]),
      'brass',
    );
    // The white stem and the two thin wires that hold the thread.
    put(g, rod(0.06, 0.24, 0.035), 'white', 0, 0.5);
    times(2, (k) =>
      put(
        g,
        line(0.01, [0, 0.6, 0], [k ? 0.09 : -0.09, 0.7, 0], [k ? 0.13 : -0.13, 0.84, 0]),
        'steel',
      ),
    );
    // The glowing thread, a small tight spiral that bends up in the middle.
    const wire = Array.from({ length: 40 }, (_, k): [number, number, number] => [
      -0.13 + k * 0.00667,
      0.84 + Math.sin((k / 39) * Math.PI) * 0.05 + Math.sin(k * 1.6) * 0.012,
      Math.cos(k * 1.6) * 0.012,
    ]);
    glow(g, line(0.009, ...wire), 0xffc26b, FILAMENT_GLOW);
    put(
      g,
      // The glass, drawn as [radius, height] from the neck to the top.
      turned([
        [0.17, 0.4],
        [0.2, 0.46],
        [0.3, 0.6],
        [0.385, 0.76],
        [0.4, 0.88],
        [0.36, 1.03],
        [0.25, 1.15],
        [0.12, 1.2],
        [0, 1.21],
      ]),
      GLASS,
    );
  },
  fuse(g) {
    // The black holder.
    put(g, box(1.45, 0.12, 0.5, 0.03), 'black', 0, 0.06);
    // A brass clip, a metal cap and a screw at each end.
    times(2, (k) => {
      const x = k ? 0.5 : -0.5;
      times(2, (n) => put(g, box(0.16, 0.42, 0.03, 0.01), 'brass', x, 0.28, n ? 0.2 : -0.2));
      put(g, bar(0.2, 0.28), 'chrome', x, 0.36);
      screw(g, k ? 0.66 : -0.66, 0.13, 0, 0.06);
    });
    // The glass tube, with the thin wire inside that can burn through.
    put(g, bar(0.185, 0.76), GLASS, 0, 0.36);
    const wire = Array.from({ length: 26 }, (_, k): [number, number, number] => [
      -0.37 + k * 0.03,
      0.36 + Math.cos(k * 1.3) * 0.035,
      Math.sin(k * 1.3) * 0.035,
    ]);
    put(g, line(0.013, ...wire), 'copper');
  },
  outlet(g) {
    // The white cover plate and the box behind it.
    put(g, sheet(rounded(0.96, 1.2, 0.09), 0.09, 0.03), 'white', 0, 0.62);
    put(g, box(0.72, 0.9, 0.34, 0.04), 'dark', 0, 0.62, -0.2);
    // Two sockets, each with two slots and a round hole. The screw sits between them.
    times(2, (k) => {
      const y = k ? 0.9 : 0.36;
      put(g, sheet(rounded(0.5, 0.4, 0.14), 0.05, 0.015), 'cream', 0, y, 0.05);
      put(g, box(0.05, 0.16, 0.04, 0.008), 'black', -0.1, y + 0.03, 0.07);
      put(g, box(0.05, 0.2, 0.04, 0.008), 'black', 0.1, y + 0.03, 0.07);
      put(g, disc(0.045, 0.04, 20), 'black', 0, y - 0.13, 0.07);
    });
    put(g, disc(0.05, 0.03, 24), 'chrome', 0, 0.63, 0.06);
  },
};
