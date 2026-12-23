/**
 * kit.ts
 * What it does: builds the 23 parts that any machine can be made of.
 * Why it exists: someone can type a machine nobody has modeled, and it still gets real parts.
 *
 * Each recipe below is a list of shapes from shapes.ts. A part is about 1.5 wide, and it stands
 * on y = 0. To change a part, change its numbers and look at it.
 */
import * as T from 'three';
import type { Look } from '../../builder/lookFor';
import { printed, WORDS_FONT, type Paint } from './paint';
import {
  ball,
  bar,
  box,
  disc,
  drawing,
  fuse,
  gear,
  GLASS,
  glow,
  line,
  loop,
  outline,
  put,
  ring,
  rod,
  rounded,
  screw,
  sheet,
  spinner,
  times,
  turned,
} from './shapes';

const HALF = Math.PI / 2;
const LED = 0x58e39a;

/** A sticker lying on top of something. */
export function sticker(
  g: T.Object3D,
  words: string,
  [w, d]: [number, number],
  [x, y, z]: [number, number, number],
  colors: [string, string] = ['#f2b211', '#16211f'],
): T.Mesh {
  const skin = printed(Math.round(w * 220), Math.round(d * 220), (c, pw, ph) => {
    [c.fillStyle] = colors;
    c.fillRect(0, 0, pw, ph);
    [, c.fillStyle] = colors;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = ph * 0.72;
    do c.font = `700 ${(size *= 0.94)}px ${WORDS_FONT}`;
    while (c.measureText(words).width > pw * 0.88);
    c.fillText(words, pw / 2, ph * 0.54);
  });
  return put(g, new T.PlaneGeometry(w, d).rotateX(-HALF), skin, x, y, z);
}

/** A black chip with silver legs. */
export function chip(g: T.Object3D, x: number, y: number, z: number, w: number, d: number): void {
  put(g, box(w, 0.09, d, 0.015), 'black', x, y + 0.05, z);
  const legs = Math.round(w / 0.075);
  times(legs * 2, (k) => {
    const side = k % 2 ? 1 : -1;
    const at = x - w / 2 + ((Math.floor(k / 2) + 0.5) * w) / legs;
    put(g, box(0.028, 0.05, 0.06, 0.005), 'steel', at, y + 0.02, z + side * (d / 2 + 0.02));
  });
  put(g, rod(0.022, 0.01, 0.022, 16), 'iron', x - w / 2 + 0.06, y + 0.097, z + d / 2 - 0.06);
}

/** A cable end: a molded plug with ridges, and metal at the tip. It points along x. */
function plug(g: T.Object3D, x: number, y: number, z: number, side: 1 | -1, look: Paint): void {
  put(g, box(0.3, 0.2, 0.26, 0.04), look, x, y, z);
  times(3, (k) => put(g, box(0.025, 0.215, 0.275, 0.01), 'black', x - 0.07 + k * 0.07, y, z));
  put(g, box(0.16, 0.12, 0.17, 0.015), 'steel', x + side * 0.2, y, z);
}

/** A flat coil of cable, wound round and round, with two ends that come out to the sides. */
function coil(g: T.Object3D, thick: number, turns: number, r: number, look: Paint): void {
  const at: [number, number, number][] = [[-0.62, thick, 0.5]];
  const steps = turns * 14;
  for (let k = 0; k <= steps; k++) {
    const a = HALF + (k / 14) * 2 * Math.PI;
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

const KIT: Record<Look, (g: T.Group) => void> = {
  battery(g) {
    put(g, box(1.42, 0.62, 0.84, 0.06), 'black', 0, 0.32);
    put(g, box(1.46, 0.16, 0.88, 0.05), 'dark', 0, 0.68);
    put(g, box(1.435, 0.24, 0.855, 0.03), 'yellow', 0, 0.3);
    times(6, (k) => put(g, rod(0.055, 0.03, 0.05, 24), 'black', -0.3 + k * 0.12, 0.77, 0.24));
    times(2, (k) => {
      const x = k ? 0.48 : -0.48;
      put(g, rod(0.17, 0.05), k ? 'black' : 'red', x, 0.78, -0.12);
      put(g, rod(0.075, 0.2, 0.07, 28), k ? 'steel' : 'brass', x, 0.88, -0.12);
      put(g, rod(0.12, 0.07, 0.12, 6), k ? 'steel' : 'brass', x, 0.85, -0.12);
      put(g, box(0.15, 0.012, 0.035, 0.004), 'white', x, 0.765, 0.16);
      if (!k) put(g, box(0.035, 0.012, 0.15, 0.004), 'white', x, 0.765, 0.16);
    });
    const front = sticker(g, 'BATTERY', [0.7, 0.18], [0, 0.3, 0.4285]);
    front.rotation.x = HALF;
  },
  switch(g) {
    put(g, box(1.2, 0.34, 0.86, 0.06), 'dark', 0, 0.17);
    put(g, sheet(rounded(1.08, 0.74, 0.08), 0.05).rotateX(-HALF), 'steel', 0, 0.36);
    put(g, box(0.72, 0.1, 0.5, 0.04), 'black', 0, 0.4);
    const rocker = new T.Group();
    rocker.position.set(0, 0.45, 0);
    rocker.rotation.z = 0.2;
    put(rocker, box(0.62, 0.2, 0.4, 0.05), 'red');
    put(rocker, box(0.035, 0.012, 0.18, 0.005), 'white', 0.18, 0.1);
    put(rocker, ring(0.07, 0.014).rotateX(HALF), 'white', -0.18, 0.1);
    g.add(rocker);
    times(2, (k) => {
      const x = k ? 0.66 : -0.66;
      put(g, box(0.22, 0.04, 0.2, 0.01), 'brass', x, 0.16);
      put(g, rod(0.065, 0.06, 0.06, 24), 'steel', x, 0.2);
      screw(g, k ? 0.46 : -0.46, 0.4, 0.29, 0.045);
      screw(g, k ? 0.46 : -0.46, 0.4, -0.29, 0.045);
    });
  },
  cable(g) {
    coil(g, 0.062, 4, 0.42, 'red');
    plug(g, -0.72, 0.13, 0.5, -1, 'cream');
    plug(g, 0.72, 0.13, 0.5, 1, 'cream');
    put(g, box(0.13, 0.5, 0.1, 0.03), 'black', -0.42, 0.24); // the strap that holds the coil
  },
  hub(g) {
    put(g, box(1.52, 0.4, 1.06, 0.07), 'dark', 0, 0.21);
    put(g, sheet(rounded(1.34, 0.88, 0.1), 0.04).rotateX(-HALF), 'black', 0, 0.42);
    times(8, (k) => put(g, box(0.035, 0.03, 0.34, 0.01), 'dark', 0.14 + k * 0.07, 0.445, -0.14));
    times(5, (k) => {
      const x = -0.54 + k * 0.27;
      put(g, box(0.2, 0.17, 0.05, 0.015), 'steel', x, 0.2, 0.525);
      put(g, box(0.15, 0.11, 0.05, 0.01), 'black', x, 0.2, 0.536);
      put(g, box(0.09, 0.02, 0.04, 0.004), 'brass', x, 0.16, 0.545);
    });
    times(3, (k) => glow(g, ball(0.045), LED, 5).position.set(-0.5 + k * 0.15, 0.45, 0.22));
    sticker(g, 'HUB', [0.36, 0.18], [-0.35, 0.443, -0.18], ['#2c3236', '#eee6d3']);
    times(4, (k) => screw(g, k % 2 ? 0.6 : -0.6, 0.45, k < 2 ? 0.37 : -0.37, 0.035));
  },
  board(g) {
    put(g, sheet(rounded(1.52, 1.06, 0.06), 0.07, 0.01).rotateX(-HALF), 'green', 0, 0.14);
    times(4, (k) => {
      const [x, z] = [k % 2 ? 0.67 : -0.67, k < 2 ? 0.44 : -0.44];
      put(g, rod(0.06, 0.1, 0.06, 6), 'brass', x, 0.05, z);
      screw(g, x, 0.2, z, 0.05);
    });
    chip(g, -0.12, 0.17, 0.02, 0.5, 0.42);
    chip(g, 0.36, 0.17, -0.3, 0.3, 0.2);
    put(g, box(0.34, 0.2, 0.3, 0.02), 'steel', 0.6, 0.27, 0.16);
    put(g, box(0.02, 0.1, 0.2, 0.004), 'black', 0.775, 0.27, 0.16);
    times(3, (k) => {
      const z = -0.26 + k * 0.24;
      put(g, rod(0.09, 0.24, 0.09, 32), 'blue', -0.55, 0.3, z);
      put(g, rod(0.075, 0.012, 0.075, 32), 'steel', -0.55, 0.424, z);
    });
    times(9, (k) => {
      const [x, z] = [-0.36 + (k % 5) * 0.13, k < 5 ? 0.36 : -0.36];
      put(g, box(0.07, 0.035, 0.04, 0.006), k % 2 ? 'walnut' : 'black', x, 0.19, z);
      put(g, box(0.085, 0.03, 0.042, 0.004), 'steel', x, 0.187, z);
    });
    times(7, (k) => {
      const z = -0.03 + k * 0.045;
      put(g, box(0.18, 0.006, 0.013, 0.002), 'brass', 0.25, 0.178, z);
    });
    glow(g, box(0.09, 0.05, 0.07, 0.01), LED, 6).position.set(0.36, 0.2, 0.4);
  },
  motor(g) {
    put(g, bar(0.42, 0.84), 'steel', -0.1, 0.46);
    put(g, bar(0.435, 0.07), 'dark', -0.46, 0.46);
    put(g, bar(0.4, 0.16, 0.34), 'dark', -0.58, 0.46);
    put(g, bar(0.435, 0.06), 'iron', 0.32, 0.46);
    put(g, bar(0.17, 0.12, 0.14), 'brass', 0.4, 0.46);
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
    times(2, (k) => put(g, box(0.12, 0.05, 0.12, 0.01), 'copper', -0.7, 0.46, k ? 0.16 : -0.16));
    times(2, (k) => put(g, box(0.16, 0.1, 0.7, 0.02), 'dark', k ? 0.2 : -0.36, 0.05));
    const shaft = spinner(g, 'x', [0.62, 0.46, 0], 1.4);
    put(shaft, bar(0.06, 0.42), 'chrome');
    put(shaft, gear(0.2, 14, 0.13, 0.02).rotateY(HALF), 'brass', 0.06);
    const band = sticker(g, 'MOTOR', [0.46, 0.17], [-0.06, 0.46, 0], ['#eee6d3', '#16211f']);
    band.rotation.x = 0.55;
    band.translateY(0.424);
  },
  wheel(g) {
    const w = spinner(g, 'z', [0, 0.62, 0], 0.8);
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
    put(g, rod(0.06, 0.24, 0.035), 'white', 0, 0.5);
    times(2, (k) =>
      put(
        g,
        line(0.01, [0, 0.6, 0], [k ? 0.09 : -0.09, 0.7, 0], [k ? 0.13 : -0.13, 0.84, 0]),
        'steel',
      ),
    );
    const wire = Array.from({ length: 40 }, (_, k): [number, number, number] => [
      -0.13 + k * 0.00667,
      0.84 + Math.sin((k / 39) * Math.PI) * 0.05 + Math.sin(k * 1.6) * 0.012,
      Math.cos(k * 1.6) * 0.012,
    ]);
    glow(g, line(0.009, ...wire), 0xffc26b, 60);
    put(
      g,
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
  fan(g) {
    put(g, rod(0.44, 0.1, 0.38), 'dark', 0, 0.05);
    put(g, rod(0.055, 0.5), 'steel', 0, 0.32, -0.06);
    put(g, disc(0.17, 0.26), 'dark', 0, 0.76, -0.12);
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
    const w = spinner(g, 'z', [0, 0.76, 0.05], 2.2);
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
  tank(g) {
    put(
      g,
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
    times(2, (k) => put(g, rod(0.55, 0.1), 'steel', 0, k ? 1.09 : 0.05));
    put(g, rod(0.2, 0.1, 0.18, 24), 'red', 0, 1.18);
    times(4, (k) => {
      const a = (k + 0.5) * HALF;
      put(g, rod(0.028, 1, 0.028, 16), 'chrome', Math.cos(a) * 0.51, 0.56, Math.sin(a) * 0.51);
      put(g, rod(0.06, 0.05, 0.06, 6), 'brass', Math.cos(a) * 0.51, 1.16, Math.sin(a) * 0.51);
    });
    put(g, bar(0.09, 0.22), 'brass', 0.56, 0.2);
  },
  pump(g) {
    put(g, box(1.2, 0.09, 0.8, 0.03), 'iron', 0, 0.05);
    times(4, (k) => screw(g, k % 2 ? 0.5 : -0.5, 0.11, k < 2 ? 0.3 : -0.3, 0.055));
    put(g, disc(0.44, 0.36), 'blue', 0, 0.56);
    put(g, disc(0.5, 0.07), 'blue', 0, 0.56, 0.17);
    times(8, (k) => {
      const a = ((k + 0.5) / 8) * 2 * Math.PI;
      put(g, disc(0.04, 0.05, 6), 'steel', Math.cos(a) * 0.45, 0.56 + Math.sin(a) * 0.45, 0.22);
    });
    put(g, bar(0.13, 0.34), 'steel', 0.56, 0.56);
    put(g, bar(0.19, 0.07), 'brass', 0.74, 0.56);
    put(g, rod(0.13, 0.26), 'steel', 0, 1.08);
    put(g, rod(0.19, 0.07), 'brass', 0, 1.22);
    put(g, bar(0.26, 0.42), 'dark', -0.5, 0.5, -0.16);
    const w = spinner(g, 'z', [0, 0.56, 0.21], 1.6);
    times(6, (k) => {
      const vane = put(w, box(0.08, 0.27, 0.05, 0.015), 'brass');
      vane.rotation.z = (k / 6) * 2 * Math.PI;
      vane.translateY(0.17);
      vane.rotateZ(0.5);
    });
    put(w, disc(0.1, 0.09), 'chrome');
    put(g, disc(0.36, 0.03), GLASS, 0, 0.56, 0.27);
  },
  hose(g) {
    coil(g, 0.088, 3, 0.45, 'leaf');
    for (const side of [-1, 1] as const) {
      put(g, bar(0.13, 0.12, 0.13, 6), 'brass', side * 0.62, 0.13, 0.5);
      put(g, bar(0.115, 0.16), 'brass', side * 0.74, 0.13, 0.5);
    }
  },
  nozzle(g) {
    put(
      g,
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
  sensor(g) {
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
    put(g, box(0.76, 0.44, 0.36, 0.07), 'white', 0, 0.74);
    put(g, box(0.46, 0.25, 0.03, 0.02), 'black', -0.07, 0.76, 0.18);
    const bars = [0.35, 0.6, 0.85, 0.6];
    bars.forEach((tall, k) =>
      glow(g, box(0.055, 0.17 * tall, 0.015, 0.004), 0x9fe8ff, 4).position.set(
        -0.2 + k * 0.09,
        0.68 + 0.085 * tall,
        0.198,
      ),
    );
    glow(g, ball(0.035), LED, 6).position.set(0.27, 0.86, 0.18);
    put(g, rod(0.07, 0.12), 'black', 0.2, 1);
    put(g, line(0.035, [0.2, 1.02, 0], [0.24, 1.14, -0.04], [0.42, 1.12, -0.2]), 'rubber');
  },
  fuse(g) {
    put(g, box(1.45, 0.12, 0.5, 0.03), 'black', 0, 0.06);
    times(2, (k) => {
      const x = k ? 0.5 : -0.5;
      times(2, (n) => put(g, box(0.16, 0.42, 0.03, 0.01), 'brass', x, 0.28, n ? 0.2 : -0.2));
      put(g, bar(0.2, 0.28), 'chrome', x, 0.36);
      screw(g, k ? 0.66 : -0.66, 0.13, 0, 0.06);
    });
    put(g, bar(0.185, 0.76), GLASS, 0, 0.36);
    const wire = Array.from({ length: 26 }, (_, k): [number, number, number] => [
      -0.37 + k * 0.03,
      0.36 + Math.cos(k * 1.3) * 0.035,
      Math.sin(k * 1.3) * 0.035,
    ]);
    put(g, line(0.013, ...wire), 'copper');
  },
  outlet(g) {
    put(g, sheet(rounded(0.96, 1.2, 0.09), 0.09, 0.03), 'white', 0, 0.62);
    put(g, box(0.72, 0.9, 0.34, 0.04), 'dark', 0, 0.62, -0.2);
    times(2, (k) => {
      const y = k ? 0.9 : 0.36;
      put(g, sheet(rounded(0.5, 0.4, 0.14), 0.05, 0.015), 'cream', 0, y, 0.05);
      put(g, box(0.05, 0.16, 0.04, 0.008), 'black', -0.1, y + 0.03, 0.07);
      put(g, box(0.05, 0.2, 0.04, 0.008), 'black', 0.1, y + 0.03, 0.07);
      put(g, disc(0.045, 0.04, 20), 'black', 0, y - 0.13, 0.07);
    });
    put(g, disc(0.05, 0.03, 24), 'chrome', 0, 0.63, 0.06);
  },
  plate(g) {
    put(g, box(1.5, 0.22, 1.16, 0.09), 'dark', 0, 0.11);
    put(g, rod(0.53, 0.04), 'chrome', 0, 0.235);
    put(g, rod(0.49, 0.05), 'black', 0, 0.25);
    times(4, (k) => glow(g, loop(0.1 + k * 0.105, 0.022), 0xff5a1f, 7).position.set(0, 0.275, 0));
    knob(g, 'steel', 0.09, 0.06).position.set(0.62, 0.22, 0.42);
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
  print(g) {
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
  screen(g) {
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
    const lid = new T.Group();
    lid.position.set(0, 0.09, -0.33);
    lid.rotation.x = -0.3;
    put(lid, sheet(rounded(1.5, 0.98, 0.07), 0.05), 'steel', 0, 0.5);
    put(lid, sheet(rounded(1.42, 0.9, 0.04), 0.012, 0.004), 'black', 0, 0.5, 0.028);
    glow(lid, new T.PlaneGeometry(1.32, 0.78), 0x2f6fb4, 1.6).position.set(0, 0.5, 0.037);
    times(4, (k) =>
      glow(
        lid,
        box([0.7, 0.95, 0.82, 0.5][k] ?? 0.5, 0.05, 0.004, 0.002),
        0xeaf5ff,
        1.5,
      ).position.set(-0.55 + ([0.7, 0.95, 0.82, 0.5][k] ?? 0.5) / 2, 0.74 - k * 0.12, 0.041),
    );
    g.add(lid);
  },
  spool(g) {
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
    times(2, (k) => put(g, sheet(rim, 0.05), 'black', 0, 0.62, k ? 0.25 : -0.25));
    times(9, (k) => put(g, ring(0.42, 0.029), 'red', 0, 0.62, -0.2 + k * 0.05));
    put(g, disc(0.42, 0.42), 'red', 0, 0.62);
    put(
      g,
      line(0.02, [0.4, 0.78, 0.1], [0.62, 0.6, 0.16], [0.7, 0.24, 0.24], [0.82, 0.03, 0.3]),
      'red',
    );
  },
  speaker(g) {
    put(g, box(0.94, 1.26, 0.62, 0.05), 'walnut', 0, 0.63);
    put(g, sheet(rounded(0.84, 1.16, 0.04), 0.03, 0.01), 'black', 0, 0.63, 0.32);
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
      put(g, disc(0.025, 0.02, 6), 'steel', k % 2 ? 0.37 : -0.37, k < 2 ? 1.16 : 0.1, 0.34),
    );
  },
  /** Code gets a body too: a stack of punched cards, the way programs used to be stored. */
  card(g) {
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
    put(g, box(1.24, 0.62, 0.94, 0.07), 'cream', 0, 0.32);
    put(g, box(1.28, 0.1, 0.98, 0.04), 'dark', 0, 0.66);
    times(4, (k) => screw(g, k % 2 ? 0.52 : -0.52, 0.73, k < 2 ? 0.38 : -0.38, 0.05));
    times(5, (k) => put(g, box(0.5, 0.025, 0.02, 0.008), 'black', -0.24, 0.2 + k * 0.055, 0.468));
    put(g, disc(0.12, 0.05), 'steel', 0.36, 0.3, 0.48);
    put(g, box(0.03, 0.13, 0.03, 0.008), 'red', 0.36, 0.34, 0.51);
    glow(g, ball(0.04), LED, 5).position.set(0.36, 0.5, 0.47);
  },
};

export function makePart(look: Look): T.Group {
  const g = new T.Group();
  KIT[look](g);
  fuse(g);
  return g;
}
