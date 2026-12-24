/**
 * kit/motion.ts
 * What it does: builds the parts that spin: motor, wheel, fan and pump.
 * Why it exists: a part that turns when the machine works shows the repair worked.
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
  gear,
  GLASS,
  put,
  ring,
  rod,
  screw,
  sheet,
  spinner,
  times,
} from '../shapes';
import { HALF, sticker } from './details';
import type { Recipes } from './details';

/** Turns each second when the machine works. Slow enough that the eye can follow them. */
const SPEED = { motor: 1.4, wheel: 0.8, fan: 2.2, pump: 1.6 };

export const MOTION: Recipes<'motor' | 'wheel' | 'fan' | 'pump'> = {
  motor(g) {
    // The can, its end caps and the brass bearing.
    put(g, bar(0.42, 0.84), 'steel', -0.1, 0.46);
    put(g, bar(0.435, 0.07), 'dark', -0.46, 0.46);
    put(g, bar(0.4, 0.16, 0.34), 'dark', -0.58, 0.46);
    put(g, bar(0.435, 0.06), 'iron', 0.32, 0.46);
    put(g, bar(0.17, 0.12, 0.14), 'brass', 0.4, 0.46);
    // Six holes in the front face and six air slots round the back.
    times(6, (k) => {
      const a = (k / 6) * 2 * Math.PI;
      put(
        g,
        bar(0.035, 0.03, 0.03, 16),
        'black',
        0.36,
        0.46 + Math.cos(a) * 0.3,
        Math.sin(a) * 0.3,
      );
      const slot = put(g, box(0.18, 0.02, 0.09, 0.008), 'black', -0.34, 0.46);
      slot.rotation.x = a;
      slot.translateY(0.415);
    });
    // Two copper terminals and two feet.
    times(2, (k) => put(g, box(0.12, 0.05, 0.12, 0.01), 'copper', -0.7, 0.46, k ? 0.16 : -0.16));
    times(2, (k) => put(g, box(0.16, 0.1, 0.7, 0.02), 'dark', k ? 0.2 : -0.36, 0.05));
    // The shaft and its small gear, which turn.
    const shaft = spinner(g, 'x', [0.62, 0.46, 0], SPEED.motor);
    put(shaft, bar(0.06, 0.42), 'chrome');
    put(shaft, gear(0.2, 14, 0.13, 0.02).rotateY(HALF), 'brass', 0.06);
    // The name band, tipped to lie on the round side.
    const band = sticker(g, 'MOTOR', [0.46, 0.17], [-0.06, 0.46, 0], ['#eee6d3', '#16211f']);
    band.rotation.x = 0.55;
    band.translateY(0.424);
  },
  wheel(g) {
    const w = spinner(g, 'z', [0, 0.62, 0], SPEED.wheel);
    // The tire and its 26 tread blocks.
    put(w, ring(0.45, 0.16), 'rubber');
    times(26, (k) => {
      const a = (k / 26) * 2 * Math.PI;
      const tread = put(
        w,
        box(0.045, 0.05, 0.26, 0.012),
        'rubber',
        Math.sin(a) * 0.6,
        Math.cos(a) * 0.6,
      );
      tread.rotation.z = -a;
    });
    // The rim, six spokes and the axle nut.
    put(w, ring(0.32, 0.045), 'chrome', 0, 0, 0.07);
    put(w, disc(0.31, 0.08), 'teal');
    times(6, (k) => {
      const a = (k / 6) * 2 * Math.PI;
      const spoke = put(
        w,
        box(0.085, 0.25, 0.14, 0.02),
        'yellow',
        Math.sin(a) * 0.19,
        Math.cos(a) * 0.19,
        0.03,
      );
      spoke.rotation.z = -a;
    });
    put(w, disc(0.105, 0.3), 'steel');
    put(w, disc(0.06, 0.36, 6), 'brass');
  },
  fan(g) {
    // The stand and the motor behind the blades.
    put(g, rod(0.44, 0.1, 0.38), 'dark', 0, 0.05);
    put(g, rod(0.055, 0.5), 'steel', 0, 0.32, -0.06);
    put(g, disc(0.17, 0.26), 'dark', 0, 0.76, -0.12);
    // The wire guard: five rings, an outer hoop and twelve spokes.
    times(5, (k) => put(g, ring(0.12 + k * 0.112, 0.012), 'chrome', 0, 0.76, 0.17));
    put(g, ring(0.57, 0.03), 'chrome', 0, 0.76, 0.06);
    times(12, (k) => {
      const a = (k / 12) * 2 * Math.PI;
      const wire = put(
        g,
        box(0.012, 0.48, 0.012, 0.004),
        'chrome',
        Math.sin(a) * 0.33,
        0.76 + Math.cos(a) * 0.33,
        0.165,
      );
      wire.rotation.z = -a;
    });
    const w = spinner(g, 'z', [0, 0.76, 0.05], SPEED.fan);
    // One blade outline, used four times, a quarter turn apart and twisted to push air.
    const petal = new T.Shape().moveTo(-0.05, 0.08);
    petal
      .bezierCurveTo(-0.22, 0.24, -0.2, 0.5, 0.02, 0.51)
      .bezierCurveTo(0.2, 0.5, 0.16, 0.24, 0.05, 0.08);
    times(4, (k) => {
      const blade = put(w, sheet(petal, 0.03, 0.008), 'teal');
      blade.rotation.set(0, 0, k * HALF);
      blade.rotateY(0.42);
    });
    put(w, disc(0.11, 0.16), 'brass');
  },
  pump(g) {
    // The iron base and its four screws.
    put(g, box(1.2, 0.09, 0.8, 0.03), 'iron', 0, 0.05);
    times(4, (k) => screw(g, k % 2 ? 0.5 : -0.5, 0.11, k < 2 ? 0.3 : -0.3, 0.055));
    // The round housing, with eight bolts round its face.
    put(g, disc(0.44, 0.36), 'blue', 0, 0.56);
    put(g, disc(0.5, 0.07), 'blue', 0, 0.56, 0.17);
    times(8, (k) => {
      const a = ((k + 0.5) / 8) * 2 * Math.PI;
      put(g, disc(0.04, 0.05, 6), 'steel', Math.cos(a) * 0.45, 0.56 + Math.sin(a) * 0.45, 0.22);
    });
    // The outlet pipe on the right, the inlet on top and the motor at the back.
    put(g, bar(0.13, 0.34), 'steel', 0.56, 0.56);
    put(g, bar(0.19, 0.07), 'brass', 0.74, 0.56);
    put(g, rod(0.13, 0.26), 'steel', 0, 1.08);
    put(g, rod(0.19, 0.07), 'brass', 0, 1.22);
    put(g, bar(0.26, 0.42), 'dark', -0.5, 0.5, -0.16);
    // Six curved vanes that turn behind a clear window.
    const w = spinner(g, 'z', [0, 0.56, 0.21], SPEED.pump);
    times(6, (k) => {
      const vane = put(w, box(0.08, 0.27, 0.05, 0.015), 'brass');
      vane.rotation.z = (k / 6) * 2 * Math.PI;
      vane.translateY(0.17);
      vane.rotateZ(0.5);
    });
    put(w, disc(0.1, 0.09), 'chrome');
    put(g, disc(0.36, 0.03), GLASS, 0, 0.56, 0.27);
  },
};
