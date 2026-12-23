/**
 * room.ts
 * What it does: the workshop around the parts: an oak bench, a repair mat, tools and daylight.
 * Why it exists: things look real when they sit somewhere. The tools only ever fill empty space,
 * and none of them is a clue.
 */
import * as T from 'three';
import { knob, sticker } from './kit';
import { dice, drawn, matPrint, paint, printed, windowLight, woodPrint, WORDS_FONT } from './paint';
import type { Paint } from './paint';
import {
  bar,
  box,
  disc,
  fuse,
  GLASS,
  line,
  loop,
  outline,
  put,
  ring,
  rod,
  rounded,
  sheet,
  times,
  turned,
} from './shapes';

const HALF = Math.PI / 2;

// ---------- tools ----------

/** A screwdriver standing on its tip, about 2.6 tall. */
function screwdriver(g: T.Object3D, color: Paint): void {
  put(
    g,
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
  times(8, (k) => {
    const a = (k / 8) * 2 * Math.PI;
    put(g, box(0.05, 0.62, 0.05, 0.02), 'black', Math.cos(a) * 0.165, 2.12, Math.sin(a) * 0.165);
  });
  put(g, rod(0.045, 1.4, 0.045, 20), 'chrome', 0, 0.78);
  put(g, box(0.12, 0.16, 0.035, 0.01), 'steel', 0, 0.08);
}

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
function wrench(g: T.Object3D): void {
  put(g, sheet(WRENCH, 0.12, 0.03), 'chrome');
  put(g, ring(0.24, 0.1), 'chrome', 0, -1.3);
}

function hammer(g: T.Object3D): void {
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

function pliers(g: T.Object3D): void {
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

function mug(g: T.Object3D): void {
  put(
    g,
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
    turned([
      [0, 0.94],
      [0.505, 0.94],
    ]),
    new T.MeshPhysicalMaterial({ name: 'coffee', color: 0x2a1006, roughness: 0.06 }),
  );
  put(g, rod(0.584, 0.16, 0.586), 'red', 0, 0.34);
  put(
    g,
    line(0.075, [0.55, 0.98, 0], [0.9, 0.96, 0], [0.98, 0.6, 0], [0.84, 0.3, 0], [0.55, 0.26, 0]),
    'cream',
  );
}

/** A roll of tape. */
function tape(g: T.Object3D, color: Paint): void {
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
function dish(g: T.Object3D): void {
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
function meter(g: T.Object3D): void {
  put(g, box(1.7, 0.42, 3.1, 0.2), 'yellow', 0, 0.21);
  put(g, box(1.42, 0.06, 2.8, 0.12), 'dark', 0, 0.43);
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

/** Lay a standing tool down on the bench. */
function flat(make: (g: T.Object3D) => void, high: number): (g: T.Object3D) => void {
  return (g) => {
    const t = new T.Group();
    make(t);
    t.rotation.x = -HALF;
    t.position.y = high;
    g.add(t);
  };
}

/** Things that can lie in an empty spot, and about how wide each one is. */
const CLUTTER: { make: (g: T.Object3D) => void; turn: number; wide: number }[] = [
  { make: meter, turn: 0.32, wide: 3 },
  { make: flat((g) => screwdriver(g, 'yellow'), 0.2), turn: 0.7, wide: 2 },
  { make: dish, turn: 0, wide: 1.8 },
  { make: mug, turn: -0.5, wide: 1.6 },
  { make: flat(wrench, 0.07), turn: -0.9, wide: 2 },
  { make: (g) => tape(g, 'teal'), turn: 0, wide: 1.3 },
  { make: flat(pliers, 0.1), turn: 0.4, wide: 1.8 },
];

/** Put tools in the empty places. Bigger places come first in the list. */
export function clutter(g: T.Object3D, places: { x: number; z: number; wide: number }[]): void {
  const left = [...CLUTTER];
  for (const p of places) {
    const k = left.findIndex((c) => c.wide <= p.wide);
    const [thing] = k < 0 ? [] : left.splice(k, 1);
    if (!thing) continue;
    const t = new T.Group();
    thing.make(t);
    fuse(t);
    t.position.set(p.x, 0, p.z);
    t.rotation.y = thing.turn;
    g.add(t);
  }
}

// ---------- the bench and the wall ----------

/** Thickness of the repair mat. */
export const MAT = 0.1;

/** The green-blue mat that the parts lie on. */
export function addMat(g: T.Object3D, wide: number, deep: number): void {
  const [w, d] = [wide / 2, deep / 2];
  const slab = new T.ExtrudeGeometry(rounded(wide, deep, 0.5), {
    depth: MAT - 0.04,
    bevelSize: 0.03,
    bevelThickness: 0.02,
    bevelSegments: 3,
    curveSegments: 16,
  });
  const at = slab.getAttribute('position');
  const uv = slab.getAttribute('uv');
  for (let k = 0; k < at.count; k++) uv.setXY(k, (at.getX(k) + w) / wide, (at.getY(k) + d) / deep);
  const print = matPrint(wide, deep);
  const skin = new T.MeshPhysicalMaterial({
    map: print,
    roughness: 0.62,
    bumpMap: paint('dark').bumpMap,
    bumpScale: 0.5,
  });
  put(g, slab.rotateX(-HALF), skin, 0, -MAT + 0.02);
}

/** The bench top. Its front edge is close to you, and the wall is at the back. */
export function addBench(g: T.Object3D, back: number, front: number): void {
  const [wide, deep] = [90, front - back];
  const wood = woodPrint();
  if (wood) wood.repeat.set(1 / 15, 1 / 15);
  const skin = new T.MeshPhysicalMaterial({
    map: wood,
    bumpMap: wood,
    bumpScale: 1.2,
    roughness: 0.46,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });
  const top = sheet(rounded(wide, deep, 0.2), 1, 0.12).rotateX(-HALF);
  put(g, top, skin, 0, -MAT - 0.5, (front + back) / 2);
  put(g, box(wide - 2, 2.4, 0.6, 0.05), 'walnut', 0, -2.4, front - 1.2);
}

/** A tool on the wall, over its own painted outline. If it is gone, you see at once. */
function hang(
  g: T.Object3D,
  make: (g: T.Object3D) => void,
  x: number,
  y: number,
  big = 1.25,
): void {
  const tool = new T.Group();
  make(tool);
  tool.scale.setScalar(big);
  tool.position.set(x, y, 0.28);
  g.add(tool);
  put(g, rod(0.05, 0.5, 0.05, 12).rotateX(HALF), 'steel', x, y + 1.62 * big, 0.2);
}

/** Painted board with holes, tools on hooks, and a shelf of repair manuals. */
export function addWall(g: T.Object3D, back: number): void {
  const wall = new T.Group();
  wall.position.z = back;
  const holes = drawn(256, 256, (c) => {
    c.fillStyle = '#4b6a69';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(255,255,255,.1)';
    c.beginPath();
    c.arc(128, 131, 21, 0, 7);
    c.fill();
    c.fillStyle = '#142222';
    c.beginPath();
    c.arc(128, 128, 19, 0, 7);
    c.fill();
  });
  if (holes) holes.repeat.set(90, 28);
  const board = new T.MeshPhysicalMaterial({ map: holes, roughness: 0.55 });
  put(wall, new T.PlaneGeometry(90, 28), board, 0, 12.5);
  put(wall, box(90, 0.7, 0.5, 0.05), 'walnut', 0, -0.1, 0.25);

  times(5, (k) =>
    hang(
      wall,
      (t) => screwdriver(t, (['red', 'yellow', 'teal', 'blue', 'red'] as const)[k] ?? 'red'),
      -8.2 + k * 0.95,
      3.1,
      1.15 - k * 0.09,
    ),
  );
  hang(wall, hammer, 5.4, 5);
  hang(wall, wrench, 7.4, 4.9, 1.35);
  hang(wall, wrench, 8.5, 5, 1.12);
  hang(wall, pliers, 10.1, 5.2, 1.2);
  hang(wall, pliers, -10.4, 5.1, 1.3);
  hang(wall, wrench, -12, 5, 1.3);
  hang(wall, hammer, -13.8, 5, 1.2);

  // The shelf.
  const shelf = new T.Group();
  shelf.position.set(-0.4, 7.4, 0.9);
  put(shelf, box(9.4, 0.22, 1.7, 0.04), 'walnut', 0, 0);
  for (const x of [-4, 4]) put(shelf, box(0.14, 0.9, 1.3, 0.03), 'iron', x, -0.5, -0.1);
  const colors: [Paint, string][] = [
    ['red', 'LAMPS'],
    ['yellow', 'ROBOTS'],
    ['teal', 'PRINTERS'],
    ['blue', 'RADIOS'],
    ['cream', 'PUMPS'],
    ['green', 'GARDENS'],
  ];
  let x = -4.2;
  colors.forEach(([color, title], k) => {
    const [thick, tall] = [0.42 + (k % 3) * 0.08, 2 - (k % 2) * 0.18];
    x += thick / 2 + 0.02;
    const book = put(shelf, box(thick, tall, 1.3, 0.04), color, x, 0.11 + tall / 2);
    const spine = sticker(
      shelf,
      title,
      [tall * 0.72, thick * 0.62],
      [x, 0.11 + tall / 2, 0.655],
      ['#f6f4ee', '#16211f'],
    );
    spine.rotation.set(HALF, 0, 0);
    spine.rotateY(HALF);
    if (k === 5) {
      book.rotation.z = spine.rotation.z = 0;
    }
    x += thick / 2;
  });
  for (const [k, jar] of [0.6, 1.9, 3.2].entries()) {
    put(
      shelf,
      turned([
        [0, 0],
        [0.5, 0],
        [0.54, 0.06],
        [0.54, 1],
        [0.46, 1.1],
      ]),
      GLASS,
      jar,
      0.11,
    );
    put(shelf, rod(0.48, 0.2), 'steel', jar, 1.3);
    put(
      shelf,
      rod(0.47, 0.55 - k * 0.1),
      (['brass', 'iron', 'copper'] as const)[k] ?? 'iron',
      jar,
      0.42 - k * 0.05,
    );
  }
  wall.add(shelf);
  fuse(wall);
  g.add(wall);
}

// ---------- light ----------

const SUN = { color: 0xffe2bd, strength: 5.2 };
const SKY = { above: new T.Color(0xd4e4ff), below: new T.Color(0x9a6a42), strength: 1.25 };
const REFLECT = 0.42;

/**
 * Daylight. The sun comes through a window on the left. The rest of the light comes from every
 * direction at once, and corners get less of it.
 */
export class Daylight {
  readonly sun = new T.SpotLight(SUN.color, SUN.strength, 0, 0.5, 0.55, 0);
  readonly sky = new T.DirectionalLight(SKY.above, 0);
  private readonly soft = new T.HemisphereLight(SKY.above, SKY.below, SKY.strength);
  private readonly from = new T.Vector3();
  private reach = 20;
  private level = 1;

  constructor(private readonly scene: T.Scene) {
    this.sun.map = windowLight();
    for (const light of [this.sun, this.sky]) {
      light.castShadow = true;
      light.shadow.mapSize.set(2048, 2048);
      light.shadow.radius = 5;
    }
    this.sky.shadow.autoUpdate = false;
    scene.add(this.sun, this.sun.target, this.sky, this.sky.target, this.soft);
  }

  /** Light an area this big, around the middle of the mat. */
  aim(reach: number): void {
    this.reach = reach;
    this.from.set(-reach * 1.05, reach * 1.5, reach * 0.62);
    this.sun.position.copy(this.from);
    this.sun.target.position.set(0, 0, -reach * 0.12);
    this.sun.angle = 0.62;
    const far = this.from.length();
    Object.assign(this.sun.shadow.camera, { near: far * 0.3, far: far * 2.4 });
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.02;
    const box3 = this.sky.shadow.camera;
    Object.assign(box3, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 1,
      far: reach * 4,
    });
    box3.updateProjectionMatrix();
    this.sky.shadow.normalBias = 0.04;
    this.sky.shadow.bias = -0.0004;
  }

  /** 1 is a bright day, and 0 is night. */
  dim(level: number): void {
    this.level = level;
    this.sun.intensity = SUN.strength * level ** 1.6;
    this.soft.intensity = SKY.strength * level;
    this.scene.environmentIntensity = REFLECT * (0.25 + 0.75 * level);
    this.scene.backgroundIntensity = 0.55 * level ** 1.4;
  }

  /** One light position for quick pictures: the middle of the sun, and an even sky. */
  quick(): void {
    this.sun.position.copy(this.from);
    this.sky.intensity = 0;
    this.sky.visible = false; // saves work on every pixel
    this.sky.shadow.needsUpdate = false;
    this.soft.color.copy(SKY.above);
  }

  /**
   * Picture number k of a long photo. The sun is a disc and not a dot, so take a new point on it
   * each time: that makes shadow edges soft. The sky is a dome, so take a new direction on it
   * each time: where the dome is blocked, it gets darker.
   */
  scatter(k: number, of: number, middle: T.Vector3): void {
    const golden = k * 2.39996; // this turn spreads the points out evenly
    const r = Math.sqrt((k + 0.5) / of) * this.reach * 0.085;
    this.sun.position.copy(this.from);
    this.sun.position.x += Math.cos(golden) * r;
    this.sun.position.z += Math.sin(golden) * r;
    const mixed = (k * 0.618034) % 1; // so that heights do not follow the sun's points
    const high = 0.06 + 0.94 * mixed;
    const flat_ = Math.sqrt(1 - high * high);
    this.sky.target.position.copy(middle);
    this.sky.position
      .set(Math.cos(golden * 1.7) * flat_, high, Math.sin(golden * 1.7) * flat_)
      .multiplyScalar(this.reach * 2)
      .add(middle);
    this.sky.visible = true;
    this.sky.intensity = 2 * SKY.strength * this.level;
    this.sky.shadow.needsUpdate = true;
    this.soft.color.setScalar(0); // the dome replaces the light from above
  }

  dispose(): void {
    this.sun.map?.dispose();
    this.sun.dispose();
    this.sky.dispose();
  }
}
