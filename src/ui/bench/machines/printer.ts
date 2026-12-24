/**
 * machines/printer.ts
 * What it does: builds the 3D printer. When it works, the head runs back and forth and a vase
 * grows.
 * Why it exists: this is the reward for the printer case: you can watch it finish a print.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { paint } from '../paint';
import {
  bar,
  box,
  disc,
  glow,
  moves,
  put,
  rod,
  rounded,
  sheet,
  times,
  turned,
  whenAlive,
} from '../shapes';
import { knob, makePart } from '../kit';
import { HALF, ramp, readout } from './common';

/** Height of the finished vase, in bench units. */
const VASE = 1.9;
/** How long the print takes. Short enough to watch to the end. */
const PRINT_SECONDS = 11;
/** How fast the head and bed swing, in radians each second. */
const HEAD_PACE = 7;
const NOZZLE_GLOW = 6;

/** A 3D printer. When it works, the head runs back and forth and a vase grows. */
export function printer(g: T.Group): void {
  // The base on four rubber feet.
  put(g, box(4.4, 0.5, 4, 0.1), 'dark', 0, 0.35);
  times(4, (k) => put(g, rod(0.22, 0.12), 'rubber', k % 2 ? 1.8 : -1.8, 0.06, k < 2 ? 1.6 : -1.6));
  // Two posts with their rails, the top bar, the control panel and the spool of plastic.
  for (const x of [-1.95, 1.95]) {
    put(g, box(0.34, 4.5, 0.34, 0.03), 'steel', x, 2.8, -0.5);
    put(g, box(0.06, 4.4, 0.02, 0.005), 'black', x, 2.8, -0.32);
    put(g, rod(0.055, 4.1, 0.055, 20), 'chrome', x * 0.83, 2.75, -0.5);
  }
  put(g, box(4.4, 0.34, 0.4, 0.05), 'steel', 0, 5.1, -0.5);
  put(g, box(1.3, 0.62, 0.1, 0.05), 'black', 0.9, 0.4, 2.02);
  readout(g, 'LAYER 1  OK', 1.1, 0.4, '#8fe3ff').position.set(0.9, 0.4, 2.08);
  knob(g, 'steel', 0.18, 0.12).rotateX(HALF).position.set(-0.2, 0.4, 2.02);
  const roll = makePart('spool');
  roll.scale.setScalar(1.3);
  roll.position.set(0, 5.15, -0.5);
  g.add(roll);

  // The bed that slides back and forth.
  const bed = new T.Group();
  bed.position.y = 0.8;
  put(bed, box(3.1, 0.08, 3.1, 0.03), 'iron');
  put(bed, sheet(rounded(3, 3, 0.06), 0.05, 0.01).rotateX(-HALF), 'black', 0, 0.07);
  times(7, (k) => put(bed, box(2.8, 0.004, 0.012, 0.001), 'dark', 0, 0.1, -1.2 + k * 0.4));
  // A vase with twisted sides, 1.9 tall.
  const vase = turned(
    Array.from({ length: 60 }, (_, k): [number, number] => {
      const y = k / 59;
      return [0.42 + Math.sin(y * 3.6 + 0.5) * 0.22, y * VASE];
    }),
    96,
  );
  // Fold the round wall into nine twisted ridges.
  const at = vase.getAttribute('position');
  for (let k = 0; k < at.count; k++) {
    const [x, y, z] = [at.getX(k), at.getY(k), at.getZ(k)];
    const a = Math.atan2(z, x);
    const fold = 1 + 0.09 * Math.sin(a * 9 + y * 2.4);
    at.setXYZ(k, x * fold, y, z * fold);
  }
  vase.computeVertexNormals();
  const skin = paint('red').clone();
  skin.side = T.DoubleSide;
  // The vase is whole from the start. This flat cut hides everything above the print height.
  const top = new T.Plane(new T.Vector3(0, -1, 0), 0);
  skin.clippingPlanes = [top];
  const grown = moves(put(bed, vase, skin, 0, 0.1, 0));
  g.add(moves(bed));

  // The bridge that rises, and the print head that runs along it.
  const bridge = new T.Group();
  put(bridge, box(4.1, 0.16, 0.16, 0.02), 'steel', 0, 0, -0.42);
  put(bridge, bar(0.05, 3.9), 'chrome', 0, 0.2, -0.36);
  for (const x of [-1.95, 1.95]) put(bridge, box(0.5, 0.6, 0.5, 0.05), 'yellow', x, 0.05, -0.5);
  const toolhead = new T.Group();
  put(toolhead, box(0.62, 0.72, 0.5, 0.06), 'yellow', 0, 0.12, -0.05);
  put(toolhead, disc(0.2, 0.05), 'black', 0, 0.16, 0.21);
  times(
    6,
    (k) =>
      (put(toolhead, box(0.05, 0.3, 0.03, 0.01), 'iron', 0, 0.16, 0.235).rotation.z = k * 0.524),
  );
  put(toolhead, box(0.3, 0.16, 0.3, 0.02), 'copper', 0, -0.32, -0.02);
  put(toolhead, rod(0.03, 0.18, 0.12, 24), 'brass', 0, -0.47, -0.02);
  bridge.add(moves(toolhead));
  g.add(bridge);
  glow(toolhead, box(0.2, 0.03, 0.03, 0.01), 0xff7a3a, NOZZLE_GLOW).position.set(0, -0.26, 0.16);
  whenAlive(bridge, (time, on) => {
    // From a first thin layer (0.02) up to the whole vase, 1.88 more.
    const tall = 0.02 + 1.88 * on * ramp(time, 0.5, PRINT_SECONDS);
    const a = time * HEAD_PACE;
    grown.visible = on > 0.01;
    top.constant = 0.9 + tall + g.getWorldPosition(new T.Vector3()).y;
    bridge.position.y = 1.44 + tall;
    toolhead.position.x = on * Math.cos(a) * 0.5 - (1 - on) * 1.2;
    bed.position.z = on * Math.sin(a) * 0.36;
  });
}
