/**
 * machines.ts
 * What it does: the whole machine for each ready case. It stands at the back of the bench,
 * broken, the whole time. When you fix it, the camera looks up and it runs.
 * Why it exists: this is the reward. No points or badges: the thing you fixed works again.
 *
 * Every recipe starts at y = 0 and is about 5 wide. whenAlive(shape, act) says what a shape does
 * once the machine works. `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { sticker, chip, knob, makePart } from './kit';
import { dice, drawn, lamp, paint, WORDS_FONT, type Paint } from './paint';
import {
  ball,
  bar,
  box,
  disc,
  fuse,
  GLASS,
  glow,
  line,
  loop,
  moves,
  outline,
  put,
  ring,
  rod,
  rounded,
  screw,
  sheet,
  times,
  turned,
  whenAlive,
} from './shapes';

export interface Machine3D {
  build: (g: T.Group) => void;
  /** How dark the room gets, from 0 to 1. Machines that give off light need a dark room. */
  dark: number;
  /** How high the camera looks, and how many units fit from the top of the view to the bottom. */
  high: number;
  tall: number;
}

const HALF = Math.PI / 2;

/** From 0 to 1, starting at `from` and taking `long` seconds, with a soft start and end. */
const ramp = (time: number, from: number, long: number): number => {
  const x = Math.min(1, Math.max(0, (time - from) / long));
  return x * x * (3 - 2 * x);
};

/** A flat bar with a row of holes, like the ones in a robot kit. It lies along x. */
function beam(g: T.Object3D, long: number, look: Paint, x: number, y: number, z: number): T.Mesh {
  const s = rounded(long, 0.34, 0.06);
  const holes = Math.floor(long / 0.28);
  times(holes, (k) =>
    s.holes.push(new T.Path().absarc((k - (holes - 1) / 2) * 0.28, 0, 0.07, 0, 6.2832, true)),
  );
  return put(g, sheet(s, 0.07, 0.012), look, x, y, z);
}

function wheel(g: T.Object3D, x: number, y: number, z: number, r: number, hub: Paint): T.Group {
  const w = new T.Group();
  w.position.set(x, y, z);
  put(w, ring(r * 0.76, r * 0.25), 'rubber');
  times(22, (k) => {
    const a = (k / 22) * 2 * Math.PI;
    const tread = put(
      w,
      box(r * 0.08, r * 0.08, r * 0.44, 0.01),
      'rubber',
      Math.sin(a) * r,
      Math.cos(a) * r,
    );
    tread.rotation.z = -a;
  });
  put(w, disc(r * 0.54, r * 0.2), hub);
  put(w, ring(r * 0.54, 0.035), 'chrome', 0, 0, r * 0.1);
  times(5, (k) => {
    const a = (k / 5) * 2 * Math.PI;
    put(w, disc(r * 0.11, r * 0.24), 'black', Math.sin(a) * r * 0.32, Math.cos(a) * r * 0.32);
  });
  put(w, disc(r * 0.13, r * 0.42, 6), 'brass');
  g.add(moves(w));
  return w;
}

/** A school robot. When it works, it drives forward, waves its arm, and drives back. */
function robot(g: T.Group): void {
  const car = new T.Group();
  g.add(car);
  const R = 0.78;
  const wheels = [
    [-1.45, 1.35],
    [1.45, 1.35],
    [-1.45, -1.35],
    [1.45, -1.35],
  ].map(([x = 0, z = 0]) => wheel(car, x, R, z, R, 'yellow'));
  for (const z of [1, -1]) {
    beam(car, 4.4, 'steel', 0, 0.82, z * 0.98);
    beam(car, 4.4, 'steel', 0, 1.5, z * 0.98);
    times(3, (k) => put(car, box(0.16, 0.72, 0.08, 0.02), 'teal', (k - 1) * 1.7, 1.16, z * 0.99));
  }
  put(car, sheet(rounded(4.2, 1.9, 0.12), 0.07).rotateX(-HALF), 'dark', 0, 0.98, 0);
  times(3, (k) => put(car, bar(0.07, 0.06), 'brass', (k - 1) * 1.7, 0.82, 1.08));
  const battery = makePart('battery');
  battery.position.set(-1.2, 1.02, 0);
  battery.scale.setScalar(0.95);
  const hub = makePart('hub');
  hub.position.set(0.5, 1.02, 0.1);
  hub.scale.setScalar(0.85);
  car.add(battery, hub);
  put(car, line(0.035, [-0.75, 1.9, -0.1], [-0.4, 2.1, 0], [-0.1, 1.7, 0.1]), 'red');
  put(car, line(0.035, [-1.6, 1.9, -0.1], [-1, 2.25, -0.3], [0, 1.7, -0.3]), 'black');
  put(car, line(0.035, [1.1, 1.3, 0.5], [1.5, 1.5, 0.8], [1.6, 0.95, 0.9]), 'red');

  // The arm: two beams that turn at the shoulder and the elbow, and a claw.
  const post = new T.Group();
  post.position.set(1.35, 1, -0.4);
  put(post, box(0.5, 1.5, 0.5, 0.05), 'steel', 0, 0.75);
  times(5, (k) => put(post, box(0.52, 0.03, 0.52, 0.01), 'iron', 0, 0.25 + k * 0.25));
  car.add(post);
  const upper = new T.Group();
  upper.position.set(0, 1.5, 0);
  post.add(moves(upper));
  put(upper, disc(0.3, 0.66), 'dark');
  put(upper, disc(0.18, 0.72, 6), 'brass');
  for (const z of [-0.22, 0.22]) beam(upper, 1.9, 'yellow', 0.8, 0, z);
  const lower = new T.Group();
  lower.position.set(1.6, 0, 0);
  upper.add(moves(lower));
  put(lower, disc(0.22, 0.6), 'dark');
  beam(lower, 1.5, 'yellow', 0.62, 0, 0);
  put(lower, box(0.3, 0.5, 0.5, 0.05), 'dark', 1.35, 0);
  const fingers = [-1, 1].map((side) => {
    const f = new T.Group();
    f.position.set(1.45, side * 0.18, 0);
    const claw = outline([
      [0, 0],
      [0.35, side * 0.22],
      [0.7, side * 0.12],
      [0.72, side * 0.02],
      [0.4, side * 0.08],
      [0.05, -side * 0.04],
    ]);
    put(f, sheet(claw, 0.22, 0.02), 'teal');
    lower.add(moves(f));
    f.userData.side = side;
    return f;
  });
  // Two lamps at the front.
  for (const z of [-0.55, 0.55]) {
    put(car, bar(0.16, 0.16), 'dark', 2.2, 1.2, z);
    glow(car, bar(0.12, 0.04), 0xfff0c8, 12).position.set(2.3, 1.2, z);
  }
  whenAlive(car, (time, on) => {
    const there = 1.1 * Math.sin(Math.min(time, 1e3) * 1.15) * on;
    car.position.x = there;
    car.position.y = Math.abs(Math.sin(time * 9)) * 0.012 * on;
    wheels.forEach((w) => (w.rotation.z = -there / R));
    upper.rotation.z = -0.5 + on * (1.15 + Math.sin(time * 1.6) * 0.22);
    lower.rotation.z = -1.15 + on * (0.25 + Math.sin(time * 1.6 + 1) * 0.3);
    fingers.forEach(
      (f) => (f.rotation.z = (f.userData.side as number) * on * (0.14 + 0.14 * Math.sin(time * 4))),
    );
  });
}

/** Numbers made of light, such as a clock. */
function readout(g: T.Object3D, words: string, w: number, h: number, color: string): T.Mesh {
  const map = drawn(512, Math.round((512 * h) / w), (c, pw, ph) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, pw, ph);
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${ph * 0.82}px ${WORDS_FONT}`;
    c.fillText(words, pw / 2, ph * 0.54, pw * 0.92);
  });
  const skin = lamp(0xffffff, 0x050607);
  skin.emissiveMap = map;
  const mesh = put(g, new T.PlaneGeometry(w, h), skin);
  whenAlive(mesh, (_, on) => (skin.emissiveIntensity = on * 2.6));
  return mesh;
}

/** A coffee maker. When it works, the plate heats up, the pot fills, and it steams. */
function coffee(g: T.Group): void {
  put(g, box(3.2, 0.5, 3, 0.16), 'red', 0, 0.25);
  put(g, box(3.1, 4.4, 1, 0.16), 'red', 0, 2.3, -1);
  put(g, box(3.2, 1.25, 2.9, 0.2), 'red', 0, 4.35);
  put(g, box(2.7, 2.9, 0.06, 0.03), 'dark', 0, 2.1, -0.49);
  put(g, box(3.22, 0.06, 2.92, 0.02), 'chrome', 0, 3.75);
  put(g, box(3.22, 0.05, 3.02, 0.02), 'chrome', 0, 0.42);
  put(
    g,
    turned([
      [0.12, 0],
      [0.55, 0.1],
      [0.9, 0.55],
      [0.92, 0.62],
    ]),
    'black',
    0,
    3.15,
    0.25,
  );
  put(g, rod(1.02, 0.06), 'chrome', 0, 0.52, 0.25);
  put(g, rod(0.95, 0.05), 'black', 0, 0.55, 0.25);
  times(4, (k) => glow(g, loop(0.28 + k * 0.2, 0.035), 0xff5a1f, 5).position.set(0, 0.575, 0.25));

  // The front panel: a clock, a switch and a lamp.
  put(g, box(1.7, 0.7, 0.06, 0.05), 'black', -0.45, 4.4, 1.45);
  readout(g, '7:04', 1.4, 0.5, '#ff9d4d').position.set(-0.45, 4.4, 1.49);
  put(g, box(0.42, 0.62, 0.1, 0.05), 'chrome', 0.95, 4.4, 1.44);
  put(g, box(0.3, 0.46, 0.14, 0.05), 'black', 0.95, 4.4, 1.48).rotation.x = -0.16;
  glow(g, box(0.16, 0.05, 0.02, 0.01), 0x58e39a, 5).position.set(0.95, 4.55, 1.57);

  // The glass pot.
  const pot = new T.Group();
  pot.position.set(0, 0.6, 0.25);
  g.add(pot);
  put(
    pot,
    turned([
      [0, 0.02],
      [0.82, 0.02],
      [0.92, 0.12],
      [1.02, 0.6],
      [0.98, 1.15],
      [0.72, 1.75],
      [0.7, 1.85],
    ]),
    GLASS,
  );
  put(pot, rod(0.76, 0.16), 'black', 0, 1.88);
  put(pot, ring(0.74, 0.045).rotateX(HALF), 'chrome', 0, 1.76);
  put(pot, rod(0.09, 0.16, 0.12), 'black', 0, 2.02);
  put(
    pot,
    line(
      0.1,
      [0.72, 1.72, 0.2],
      [1.25, 1.75, 0.45],
      [1.4, 1.2, 0.5],
      [1.25, 0.6, 0.42],
      [1, 0.5, 0.3],
    ),
    'black',
  );
  times(4, (k) =>
    put(pot, box(0.2, 0.025, 0.01, 0.004), 'white', -0.3, 0.35 + k * 0.28, 0.97 - k * 0.045),
  );
  const drink = new T.MeshPhysicalMaterial({ name: 'coffee', color: 0x2a1006, roughness: 0.08 });
  const level = put(
    pot,
    turned([
      [0, 0.05],
      [0.8, 0.05],
      [0.89, 0.14],
      [0.98, 0.6],
      [0.95, 1.1],
      [0, 1.1],
    ]),
    drink,
  );
  whenAlive(level, (time, on) => {
    level.scale.set(1, 0.06 + 0.94 * on * ramp(time, 0.4, 7), 1);
  });
  const stream = put(g, rod(0.035, 1, 0.035, 12), drink, 0, 0, 0.25);
  whenAlive(stream, (time, on) => {
    const flows = on > 0.5 && time > 0.5 && time < 8.5;
    stream.visible = flows;
    const low = 0.7 + ramp(time, 0.4, 7) * 1.05;
    stream.scale.y = 3.2 - low;
    stream.position.y = (3.2 + low) / 2;
  });
  steam(g, 0, 3, 1.5, 0.9);
  sticker(g, 'HOT', [0.5, 0.2], [1.1, 0.3, 1.505], ['#d0391d', '#f4f3ee']).rotation.x = HALF;
}

/** Curls of steam that rise, fade and start again. */
function steam(g: T.Object3D, x: number, y: number, z: number, wide: number): void {
  const map = drawn(128, 128, (c) => {
    const soft = c.createRadialGradient(64, 64, 2, 64, 64, 62);
    soft.addColorStop(0, 'rgba(255,255,255,.55)');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = soft;
    c.fillRect(0, 0, 128, 128);
  });
  const next = dice(4);
  times(12, (k) => {
    const skin = new T.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
    const puff = new T.Sprite(skin);
    puff.renderOrder = 5;
    const [side, late] = [next() - 0.5, next()];
    whenAlive(puff, (time, on) => {
      const life = (time * 0.28 + late) % 1;
      const shown = on * ramp(time, 1, 2) * Math.sin(life * Math.PI);
      puff.visible = shown > 0.01;
      skin.opacity = shown * 0.2;
      puff.position.set(
        x + side * wide + Math.sin(life * 5 + k) * 0.16,
        y + life * 2.4,
        z + side * 0.3,
      );
      puff.scale.setScalar(0.5 + life * 1.3);
    });
    g.add(puff);
  });
}

/** A 3D printer. When it works, the head runs back and forth and a vase grows. */
function printer(g: T.Group): void {
  put(g, box(4.4, 0.5, 4, 0.1), 'dark', 0, 0.35);
  times(4, (k) => put(g, rod(0.22, 0.12), 'rubber', k % 2 ? 1.8 : -1.8, 0.06, k < 2 ? 1.6 : -1.6));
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

  const bed = new T.Group();
  bed.position.y = 0.8;
  put(bed, box(3.1, 0.08, 3.1, 0.03), 'iron');
  put(bed, sheet(rounded(3, 3, 0.06), 0.05, 0.01).rotateX(-HALF), 'black', 0, 0.07);
  times(7, (k) => put(bed, box(2.8, 0.004, 0.012, 0.001), 'dark', 0, 0.1, -1.2 + k * 0.4));
  // A vase with twisted sides, 1.9 tall.
  const vase = turned(
    Array.from({ length: 60 }, (_, k): [number, number] => {
      const y = k / 59;
      return [0.42 + Math.sin(y * 3.6 + 0.5) * 0.22, y * 1.9];
    }),
    96,
  );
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
  const top = new T.Plane(new T.Vector3(0, -1, 0), 0);
  skin.clippingPlanes = [top];
  const grown = moves(put(bed, vase, skin, 0, 0.1, 0));
  g.add(moves(bed));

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
  glow(toolhead, box(0.2, 0.03, 0.03, 0.01), 0xff7a3a, 6).position.set(0, -0.26, 0.16);
  whenAlive(bridge, (time, on) => {
    const tall = 0.02 + 1.88 * on * ramp(time, 0.5, 11);
    const a = time * 7;
    grown.visible = on > 0.01;
    top.constant = 0.9 + tall + g.getWorldPosition(new T.Vector3()).y;
    bridge.position.y = 1.44 + tall;
    toolhead.position.x = on * Math.cos(a) * 0.5 - (1 - on) * 1.2;
    bed.position.z = on * Math.sin(a) * 0.36;
  });
}

/** A laptop, and the router next to it. When it works, a page loads. */
function laptop(g: T.Group): void {
  const pc = new T.Group();
  pc.position.set(-0.5, 0, 0.6);
  pc.rotation.y = 0.12;
  g.add(pc);
  put(pc, sheet(rounded(4.6, 3, 0.2), 0.16, 0.04).rotateX(-HALF), 'steel', 0, 0.1);
  put(pc, sheet(rounded(4.1, 1.45, 0.06), 0.02, 0.005).rotateX(-HALF), 'iron', 0, 0.185, -0.42);
  times(56, (k) => {
    const [col, row] = [k % 14, Math.floor(k / 14)];
    put(pc, box(0.25, 0.05, 0.28, 0.03), 'black', -1.86 + col * 0.286, 0.21, -0.95 + row * 0.335);
  });
  put(pc, box(1.5, 0.05, 0.28, 0.03), 'black', 0, 0.21, 0.22);
  put(pc, sheet(rounded(1.4, 0.86, 0.06), 0.02, 0.006).rotateX(-HALF), 'iron', 0, 0.183, 0.92);
  const lid = new T.Group();
  lid.position.set(0, 0.2, -1.46);
  lid.rotation.x = -0.28;
  pc.add(lid);
  put(pc, bar(0.09, 3.4), 'iron', 0, 0.19, -1.47);
  put(lid, sheet(rounded(4.6, 3.05, 0.2), 0.09, 0.03), 'steel', 0, 1.55);
  put(lid, sheet(rounded(4.44, 2.88, 0.12), 0.02, 0.005), 'black', 0, 1.55, 0.05);
  // The page: a bar at the top, a picture, and lines of words. They arrive one by one.
  const back = glow(lid, new T.PlaneGeometry(4.2, 2.62), 0xf3f6f8, 0.85);
  back.position.set(0, 1.56, 0.066);
  (back.material as T.MeshStandardMaterial).color.set(0x0a0f14); // black while it is off
  const parts: [number, number, number, number, number][] = [
    [0, 2.68, 4.2, 0.34, 0x1f5fa8],
    [-1.05, 1.78, 1.8, 1.16, 0xf2b211],
    [0.98, 2.2, 1.7, 0.2, 0x16211f],
    [0.86, 1.86, 1.46, 0.1, 0x7d8a86],
    [0.96, 1.66, 1.66, 0.1, 0x7d8a86],
    [0.76, 1.46, 1.26, 0.1, 0x7d8a86],
    [0.4, 1.2, 0.56, 0.22, 0x2a7354],
    [-1.3, 0.72, 1.24, 0.7, 0xc8431f],
    [0, 0.72, 1.24, 0.7, 0x1f7f7c],
    [1.3, 0.72, 1.24, 0.7, 0x5b4b8a],
  ];
  parts.forEach(([x, y, w, h, color], k) => {
    const skin = lamp(color, 0x000000);
    const block = put(lid, new T.PlaneGeometry(w, h), skin, x, y, 0.07 + k * 0.0006);
    whenAlive(block, (time, on) => {
      const here = on * ramp(time, 0.7 + k * 0.16, 0.35);
      block.visible = here > 0.01;
      block.scale.set(0.9 + 0.1 * here, here, 1);
      skin.emissiveIntensity = 0.95 * here;
    });
  });
  const box3 = new T.Group();
  box3.position.set(3.1, 0, -0.9);
  box3.rotation.y = -0.35;
  put(box3, box(1.7, 0.4, 1.2, 0.12), 'white', 0, 0.24);
  put(box3, box(1.72, 0.05, 1.22, 0.02), 'dark', 0, 0.12);
  for (const x of [-0.6, 0.6]) {
    const stick = put(box3, box(0.14, 1.7, 0.07, 0.03), 'white', x, 1.2, -0.5);
    stick.rotation.z = -x * 0.22;
  }
  times(5, (k) => {
    const dot = glow(box3, box(0.1, 0.05, 0.03, 0.01), 0x58e39a, 6);
    dot.position.set(-0.4 + k * 0.2, 0.27, 0.605);
    const skin = dot.material as T.MeshStandardMaterial;
    whenAlive(dot, (time, on) => {
      const blink = k < 2 || Math.sin(time * (7 + k * 3.1) + k) > -0.2 ? 1 : 0.15;
      skin.emissiveIntensity = 6 * on * blink;
    });
  });
  g.add(box3);
  // The phone, which worked all along.
  const phone = new T.Group();
  phone.position.set(2.9, 0, 1.5);
  phone.rotation.y = -0.5;
  put(phone, sheet(rounded(0.95, 1.9, 0.16), 0.1, 0.03).rotateX(-HALF), 'black', 0, 0.07);
  const lit = lamp(0x9ec7f2, 0x101418);
  lit.emissiveIntensity = 0.7;
  put(phone, sheet(rounded(0.85, 1.78, 0.12), 0.006, 0.002).rotateX(-HALF), lit, 0, 0.125);
  g.add(phone);
}

/** A string of eight bulbs between two posts. When it works, they come on one after another. */
function lights(g: T.Group): void {
  const colors = [0xff3b24, 0xffb52e, 0x35c96b, 0x3b8cff, 0xff4fa0, 0xffd43b, 0x2fd6c8, 0xff6a2b];
  for (const x of [-3.5, 3.5]) {
    put(
      g,
      turned([
        [0, 0],
        [0.62, 0],
        [0.62, 0.08],
        [0.5, 0.16],
        [0.16, 0.22],
        [0.1, 0.4],
      ]),
      'iron',
      x,
      0,
    );
    put(g, rod(0.07, 4, 0.06, 28), 'brass', x, 2.2);
    put(g, ball(0.13), 'brass', x, 4.28);
  }
  const sag = (x: number): number => 4.1 - 1.5 * (1 - (x / 3.5) ** 2);
  const path = Array.from({ length: 29 }, (_, k): [number, number, number] => {
    const x = -3.5 + k * 0.25;
    return [x, sag(x), 0];
  });
  put(g, line(0.04, ...path), 'green');
  put(
    g,
    line(
      0.025,
      ...path.map(([x, y], k): [number, number, number] => [
        x,
        y + Math.sin(k * 1.4) * 0.05,
        Math.cos(k * 1.4) * 0.05,
      ]),
    ),
    'green',
  );
  colors.forEach((color, k) => {
    const x = -3.06 + k * 0.874;
    const y = sag(x);
    put(g, rod(0.13, 0.3, 0.12, 24), 'green', x, y - 0.16);
    put(g, loop(0.13, 0.02), 'green', x, y - 0.29);
    const skin = new T.MeshPhysicalMaterial({
      name: `bulb ${k}`,
      color: new T.Color(color).multiplyScalar(0.45),
      emissive: color,
      emissiveIntensity: k < 4 ? 1.5 : 0,
      roughness: 0.12,
      clearcoat: 1,
    });
    const glassy = put(
      g,
      turned([
        [0, -0.86],
        [0.05, -0.83],
        [0.17, -0.62],
        [0.235, -0.36],
        [0.22, -0.16],
        [0.12, 0],
      ]),
      skin,
      x,
      y - 0.28,
    );
    const shine = new T.PointLight(color, 0, 7, 1.6);
    shine.position.set(x, y - 0.8, 0.3);
    if (k % 2 === 0) g.add(shine);
    whenAlive(glassy, (time, on) => {
      const lit = on * ramp(time, 0.25 + k * 0.13, 0.2);
      const twinkle = 1 + 0.18 * Math.sin(time * 3 + k * 1.9);
      skin.emissiveIntensity = Math.max(k < 4 ? 1.5 : 0, 4.2 * lit * twinkle);
      shine.intensity = 16 * lit * twinkle;
      glassy.rotation.z = Math.sin(time * 1.3 + k) * 0.05 * on;
    });
  });
}

/** A small greenhouse. When it works, the fan turns and the plants stand up again. */
function greenhouse(g: T.Group): void {
  const [W, D, H, TOP] = [2.5, 1.6, 2.5, 3.7];
  put(g, box(2 * W + 0.4, 0.3, 2 * D + 0.4, 0.05), 'walnut', 0, 0.15);
  put(g, box(2 * W + 0.1, 0.5, 2 * D + 0.1, 0.04), 'white', 0, 0.5);
  const stick = (a: [number, number, number], b: [number, number, number], r = 0.055): void => {
    const [from, to] = [new T.Vector3(...a), new T.Vector3(...b)];
    const s = put(g, box(r * 2, from.distanceTo(to) + r, r * 2, 0.015), 'white');
    s.position.copy(from).lerp(to, 0.5);
    s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  };
  const pane = (...p: [number, number, number][]): void => {
    const shape = new T.BufferGeometry();
    const [a, b, c, d] = p as unknown as [number[], number[], number[], number[]];
    shape.setAttribute(
      'position',
      new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
    );
    shape.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0), 2));
    shape.computeVertexNormals();
    put(g, shape, GLASS);
  };
  times(5, (k) => {
    const x = -W + k * W * 0.5;
    for (const z of [-D, D]) {
      stick([x, 0.7, z], [x, H, z]);
      stick([x, H, z], [x, TOP, 0]);
    }
    if (k < 4) {
      const n = x + W * 0.5;
      for (const z of [-D, D]) {
        pane([x, 0.75, z], [n, 0.75, z], [n, H, z], [x, H, z]);
        if (z < 0 || k !== 1) pane([x, H, z], [n, H, z], [n, TOP, 0], [x, TOP, 0]);
      }
    }
  });
  for (const z of [-D, D]) stick([-W, H, z], [W, H, z]);
  stick([-W, TOP, 0], [W, TOP, 0], 0.075);
  for (const x of [-W, W]) {
    stick([x, H, -D], [x, H, D]);
    pane([x, 0.75, -D], [x, 0.75, D], [x, H, D], [x, H, -D]);
  }
  // Two beds of soil with plants.
  const soil = new T.MeshStandardMaterial({ name: 'soil', color: 0x3a2415, roughness: 1 });
  const next = dice(9);
  for (const z of [-0.75, 0.75]) {
    put(g, box(4.3, 0.36, 0.95, 0.05), 'walnut', 0, 0.86, z);
    put(g, box(4.12, 0.05, 0.8, 0.02), soil, 0, 1.05, z);
    times(7, (k) => {
      const plant = new T.Group();
      plant.position.set(-1.8 + k * 0.6, 1.06, z + (next() - 0.5) * 0.2);
      const size = 0.75 + next() * 0.5;
      put(plant, line(0.025, [0, 0, 0], [0.02, 0.3 * size, 0], [0, 0.62 * size, 0.03]), 'leaf');
      times(9, (n) => {
        const leaf = new T.Shape().moveTo(0, 0);
        leaf.bezierCurveTo(0.13, 0.1, 0.1, 0.3, 0, 0.38).bezierCurveTo(-0.1, 0.3, -0.13, 0.1, 0, 0);
        const l = put(
          plant,
          sheet(leaf, 0.016, 0.005),
          n % 3 ? 'leaf' : 'green',
          0,
          (0.12 + (n / 9) * 0.5) * size,
        );
        l.rotation.set(0.95 - n * 0.06, n * 2.4, 0, 'YXZ');
        l.scale.setScalar(size * (1.1 - n * 0.05));
      });
      if (k % 2) put(plant, ball(0.085), 'red', 0.12, 0.42 * size, 0.12);
      const droop = 0.42 + next() * 0.25;
      whenAlive(plant, (time, on) => {
        const up = on * ramp(time, 0.5 + k * 0.12, 1.6);
        plant.rotation.z = droop * (1 - up) + Math.sin(time * 1.7 + k) * 0.03 * on;
        plant.scale.setScalar(0.86 + 0.14 * up);
      });
      g.add(plant);
    });
  }
  const fan = makePart('fan');
  fan.scale.setScalar(0.8);
  fan.position.set(-1.7, 2.05, -1.25);
  const sensor = makePart('sensor');
  sensor.scale.setScalar(0.62);
  sensor.position.set(0.62, 0.95, 1.05);
  g.add(fan, sensor);
  put(g, box(1.7, 0.95, 0.2, 0.06), 'dark', 1.5, 0.72, D + 0.28);
  put(g, box(1.5, 0.6, 0.04, 0.03), 'black', 1.5, 0.78, D + 0.38);
  readout(g, 'SOIL 41%', 1.4, 0.5, '#9dffb0').position.set(1.5, 0.78, D + 0.405);
}

/** An old computer with a receipt printer. When it works, the right total comes out. */
function program(g: T.Group): void {
  const pc = new T.Group();
  pc.position.set(-1.15, 0, -0.1);
  g.add(pc);
  put(pc, box(3.4, 0.85, 2.6, 0.1), 'cream', 0, 0.45);
  times(9, (k) => put(pc, box(0.9, 0.035, 0.03, 0.01), 'black', -0.95, 0.22 + k * 0.055, 1.3));
  put(pc, box(1.2, 0.3, 0.05, 0.02), 'dark', 0.85, 0.55, 1.3);
  put(pc, box(0.95, 0.04, 0.06, 0.01), 'black', 0.85, 0.55, 1.32);
  glow(pc, box(0.09, 0.05, 0.03, 0.01), 0x58e39a, 6).position.set(1.5, 0.25, 1.31);
  put(pc, box(3, 2.5, 1.1, 0.2), 'cream', 0, 2.2, 0.55);
  put(pc, box(2.4, 1.9, 1.2, 0.3), 'cream', 0, 2.15, -0.35);
  put(pc, sheet(rounded(2.62, 2.05, 0.2), 0.06), 'dark', 0, 2.27, 1.09);
  const screen = (total: string): T.Texture | null =>
    drawn(512, 400, (c) => {
      c.fillStyle = '#021007';
      c.fillRect(0, 0, 512, 400);
      c.fillStyle = '#6dff9e';
      c.font = '600 34px "IBM Plex Mono", monospace';
      [
        'total = sum(prices)',
        'total -= coupon',
        'total *= 1 + tax',
        'print(round(total, 2))',
        '',
        `> ${total}`,
      ].forEach((words, k) => c.fillText(words, 28, 66 + k * 56));
      c.fillStyle = 'rgba(0,0,0,.28)';
      for (let y = 0; y < 400; y += 4) c.fillRect(0, y, 512, 1.6);
    });
  const [wrong, right] = [screen('$19.76'), screen('$21.95')];
  const lit = lamp(0xffffff, 0x04100a);
  lit.emissiveMap = wrong;
  lit.roughness = 0.12;
  const face = new T.PlaneGeometry(2.4, 1.86, 24, 18);
  const at = face.getAttribute('position');
  for (let k = 0; k < at.count; k++)
    at.setZ(k, 0.16 * (1 - (at.getX(k) / 1.5) ** 2) * (1 - (at.getY(k) / 1.2) ** 2));
  face.computeVertexNormals();
  const tube = put(pc, face, lit, 0, 2.27, 1.1);
  whenAlive(tube, (time, on) => {
    lit.emissiveIntensity = 0.35 + 1.5 * on * (0.96 + 0.04 * Math.sin(time * 40));
    lit.emissiveMap = on > 0.5 ? right : wrong;
  });
  times(2, (k) =>
    knob(pc, 'dark', 0.09, 0.08, 16)
      .rotateX(HALF)
      .position.set(1.1 + k * 0.24, 1.08, 1.1),
  );

  const keys = new T.Group();
  keys.position.set(-1.15, 0, 2.15);
  put(keys, box(3.4, 0.28, 1.15, 0.08), 'cream', 0, 0.16).rotation.x = 0.06;
  times(48, (k) => {
    const [col, row] = [k % 12, Math.floor(k / 12)];
    const key = put(
      keys,
      box(0.21, 0.13, 0.19, 0.035),
      col === 0 || col === 11 ? 'dark' : 'white',
      -1.38 + col * 0.25,
      0.35 - row * 0.014,
      -0.35 + row * 0.225,
    );
    key.rotation.x = 0.06;
  });
  g.add(keys);

  // The receipt printer.
  const till = new T.Group();
  till.position.set(2.15, 0, 0.5);
  till.rotation.y = -0.3;
  g.add(till);
  put(till, box(1.7, 1.15, 1.9, 0.16), 'dark', 0, 0.58);
  put(till, box(1.36, 0.07, 0.16, 0.02), 'black', 0, 1.15, 0.1);
  put(till, box(1.4, 0.02, 0.05, 0.005), 'chrome', 0, 1.18, 0.02);
  glow(till, ball(0.05), 0x58e39a, 6).position.set(0.62, 0.9, 0.96);
  chip(till, -0.5, 1.15, -0.55, 0.3, 0.2);
  screw(till, 0.62, 1.16, -0.72);
  const words = drawn(320, 640, (c, w, h) => {
    c.fillStyle = '#fbfaf5';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#16211f';
    c.textAlign = 'center';
    c.font = `700 64px ${WORDS_FONT}`;
    c.fillText('RECEIPT', w / 2, 84);
    c.font = '500 30px "IBM Plex Mono", monospace';
    [
      ['Lamp', '14.50'],
      ['Tape', ' 8.27'],
      ['Coupon', '-2.50'],
      ['Tax', ' 1.68'],
    ].forEach(([a = '', b = ''], k) => {
      c.textAlign = 'left';
      c.fillText(a, 26, 160 + k * 52);
      c.textAlign = 'right';
      c.fillText(b, w - 26, 160 + k * 52);
    });
    c.fillRect(26, 356, w - 52, 4);
    c.textAlign = 'center';
    c.font = `700 92px ${WORDS_FONT}`;
    c.fillText('$21.95', w / 2, 462);
  });
  const paper = new T.MeshStandardMaterial({
    name: 'paper',
    map: words,
    roughness: 0.9,
    side: T.DoubleSide,
  });
  const long = 2.5;
  const strip = new T.PlaneGeometry(1.24, long, 1, 40);
  const flat = strip.getAttribute('position').clone();
  const slip = put(till, strip, paper, 0, 1.12, 0.1);
  whenAlive(slip, (time, on) => {
    // It comes out in short pushes, one for each line, and curls forward as it gets longer.
    const lines = Math.min(9, Math.max(0, time - 0.6) * 3.2);
    const out = (on * (Math.floor(lines) + ramp(lines % 1, 0, 0.5))) / 9;
    slip.visible = out > 0.01;
    const p = strip.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      const up = flat.getY(k) + long / 2 - long * (1 - out);
      const above = Math.max(0, up);
      p.setXYZ(k, flat.getX(k), up - above * above * 0.06, above * above * 0.17);
    }
    p.needsUpdate = true;
    strip.computeVertexNormals();
  });
}

export const MACHINES: Record<string, Machine3D> = {
  lights: { build: lights, dark: 0.72, high: 2.3, tall: 6.6 },
  coffee: { build: coffee, dark: 0.28, high: 2.5, tall: 7.4 },
  laptop: { build: laptop, dark: 0.3, high: 1.5, tall: 5.4 },
  robot: { build: robot, dark: 0.2, high: 1.8, tall: 6 },
  printer: { build: printer, dark: 0.22, high: 3.1, tall: 8.2 },
  program: { build: program, dark: 0.45, high: 1.8, tall: 6 },
  greenhouse: { build: greenhouse, dark: 0.15, high: 1.9, tall: 6 },
};

/** Build the machine for a case, or give null if nobody has modeled it. */
export function makeMachine(id: string): T.Group | null {
  const recipe = MACHINES[id];
  if (!recipe) return null;
  const g = new T.Group();
  recipe.build(g);
  fuse(g);
  return g;
}
