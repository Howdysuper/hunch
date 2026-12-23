/**
 * kit.ts
 * What it does: builds every 3D part from boxes, rods and rings.
 * Why it exists: one small kit covers any machine. There are no model files, so there is nothing
 * to download and nothing to license.
 *
 * How to read it: put(group, shape, paint, x, y, z). x goes right, y goes up, z comes toward
 * you. A part is about 1.5 wide and stands on y = 0.
 */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Look } from '../../builder/lookFor';

/** Color, how metallic (0 to 1), and how rough (0 is a mirror). */
const PAINTS = {
  steel: [0xc9ced1, 1, 0.3],
  dark: [0x2b3234, 0.7, 0.42],
  brass: [0xd9a441, 1, 0.28],
  copper: [0xc46b3c, 1, 0.32],
  black: [0x1d2122, 0, 0.55],
  cream: [0xefe9da, 0, 0.6],
  red: [0xc8431f, 0, 0.45],
  blue: [0x2b5f9e, 0, 0.45],
  green: [0x1f6b4c, 0, 0.5],
  water: [0x3f7fc4, 0, 0.15],
  mirror: [0xf4f4f4, 1, 0.08],
} as const;
export type Paint = keyof typeof PAINTS;

export function paint(name: Paint): T.MeshStandardMaterial {
  const [color, metalness, roughness] = PAINTS[name];
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}

/** Clear, like a bulb or a jar. */
export const glass = (): T.MeshStandardMaterial =>
  new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.05,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });

export function put(
  g: T.Group,
  shape: T.BufferGeometry,
  look: Paint | T.Material,
  x = 0,
  y = 0,
  z = 0,
): T.Mesh {
  const mesh = new T.Mesh(shape, typeof look === 'string' ? paint(look) : look);
  mesh.position.set(x, y, z);
  mesh.castShadow = !mesh.material.transparent;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

const HALF = Math.PI / 2;
export const box = (w: number, h: number, d: number, r = 0.05): T.BufferGeometry =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));
/** A rod that stands up. `top` makes it a cone. */
export const rod = (r: number, long: number, top = r): T.BufferGeometry =>
  new T.CylinderGeometry(top, r, long, 40);
/** A rod lying left to right. */
export const bar = (r: number, long: number, end = r): T.BufferGeometry =>
  rod(r, long, end).rotateZ(-HALF);
/** A rod pointing at you, like a coin seen from the front. */
export const disc = (r: number, thick: number): T.BufferGeometry => rod(r, thick).rotateX(HALF);
export const ball = (r: number): T.BufferGeometry => new T.SphereGeometry(r, 28, 20);
/** A ring facing you. */
export const ring = (r: number, thick: number): T.BufferGeometry =>
  new T.TorusGeometry(r, thick, 12, 48);
/** A ring lying flat. */
const loop = (r: number, thick: number): T.BufferGeometry => ring(r, thick).rotateX(HALF);
/** A thin line through some points. */
export const line = (thick: number, ...at: [number, number, number][]): T.BufferGeometry =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(
      at.map((p) => new T.Vector3(...p)),
      false,
      'catmullrom',
      0.1,
    ),
    60,
    thick,
    8,
  );

/**
 * How parts come to life. scene.ts looks for these three notes when the machine is fixed:
 * glow: how brightly to light up. spin: which way to turn. draw: a line that draws itself.
 */
export function glow(g: T.Group, shape: T.BufferGeometry, color: number, strength: number): T.Mesh {
  const light = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0 });
  const mesh = put(g, shape, light);
  mesh.userData.glow = strength;
  return mesh;
}
function spinner(g: T.Group, axis: 'x' | 'z', x: number, y: number, z = 0): T.Group {
  const s = new T.Group();
  s.position.set(x, y, z);
  s.userData.spin = axis;
  g.add(s);
  return s;
}
function drawing(g: T.Group, shape: T.BufferGeometry, look: Paint): void {
  put(g, shape, look).userData.draw = true;
}

/** Repeat something n times. */
const times = (n: number, f: (k: number) => void): void => {
  for (let k = 0; k < n; k++) f(k);
};

const KIT: Record<Look, (g: T.Group) => void> = {
  battery(g) {
    put(g, box(1.5, 0.72, 0.85), 'black', 0, 0.36);
    put(g, box(1.52, 0.2, 0.87), 'red', 0, 0.5);
    put(g, rod(0.1, 0.18), 'brass', -0.45, 0.8);
    put(g, rod(0.1, 0.18), 'steel', 0.45, 0.8);
  },
  switch(g) {
    put(g, box(1.15, 0.4, 0.85), 'black', 0, 0.2);
    put(g, box(0.62, 0.26, 0.46), 'red', 0, 0.46).rotation.z = 0.24;
    put(g, bar(0.08, 1.5), 'brass', 0, 0.16);
  },
  cable(g) {
    times(4, (k) => put(g, loop(0.45 - k * 0.012, 0.062), 'red', 0, 0.08 + k * 0.11));
    put(g, bar(0.055, 1.3), 'red', 0, 0.1, 0.42);
    times(2, (k) => put(g, box(0.34, 0.24, 0.28), 'cream', k ? 0.72 : -0.72, 0.13, 0.42));
  },
  hub(g) {
    put(g, box(1.5, 0.42, 1.05), 'dark', 0, 0.21);
    put(g, box(1.2, 0.05, 0.72), 'black', 0, 0.43);
    times(4, (k) => put(g, box(0.2, 0.16, 0.12), 'cream', -0.48 + k * 0.32, 0.2, 0.5));
    times(3, (k) => glow(g, ball(0.06), 0x58e39a, 3).position.set(-0.4 + k * 0.2, 0.47, -0.2));
  },
  board(g) {
    put(g, box(1.5, 0.1, 1.05), 'green', 0, 0.12);
    put(g, box(0.5, 0.14, 0.5), 'black', -0.1, 0.23);
    put(g, box(0.3, 0.22, 0.36), 'steel', 0.56, 0.26, 0.2);
    times(4, (k) => put(g, rod(0.08, 0.24), 'blue', -0.56, 0.28, -0.34 + k * 0.22));
    glow(g, box(0.12, 0.08, 0.12), 0x58e39a, 3).position.set(0.32, 0.21, -0.34);
  },
  motor(g) {
    put(g, bar(0.42, 0.95), 'steel', -0.12, 0.44);
    put(g, bar(0.44, 0.22), 'dark', -0.6, 0.44);
    put(g, bar(0.3, 0.14), 'dark', 0.42, 0.44);
    const shaft = spinner(g, 'x', 0.68, 0.44);
    put(shaft, bar(0.08, 0.42), 'brass');
    put(shaft, box(0.1, 0.5, 0.14), 'brass', 0.1); // a flag, so you can see it turn
  },
  wheel(g) {
    const w = spinner(g, 'z', 0, 0.6);
    put(w, ring(0.44, 0.15), 'black');
    put(w, disc(0.34, 0.16), 'blue');
    times(5, (k) => {
      const turn = (k * 2 * Math.PI) / 5;
      const spoke = put(
        w,
        box(0.09, 0.3, 0.22),
        'cream',
        Math.sin(turn) * 0.2,
        Math.cos(turn) * 0.2,
      );
      spoke.rotation.z = -turn;
    });
    put(w, disc(0.1, 0.34), 'brass');
  },
  bulb(g) {
    put(g, rod(0.2, 0.4), 'brass', 0, 0.2);
    glow(g, ring(0.1, 0.028), 0xffd48a, 7).position.y = 0.72;
    put(g, ball(0.38), glass(), 0, 0.74).renderOrder = 2;
  },
  fan(g) {
    put(g, rod(0.4, 0.1), 'dark', 0, 0.05);
    put(g, rod(0.06, 0.5), 'steel', 0, 0.3);
    put(g, ring(0.56, 0.035), 'steel', 0, 0.72, 0.1);
    const w = spinner(g, 'z', 0, 0.72, 0.1);
    times(4, (k) => {
      const turn = k * HALF;
      const blade = put(
        w,
        box(0.22, 0.46, 0.04),
        'blue',
        Math.sin(turn) * 0.28,
        Math.cos(turn) * 0.28,
      );
      blade.rotation.set(0, 0.5, -turn);
    });
    put(w, disc(0.1, 0.2), 'brass');
  },
  tank(g) {
    put(g, rod(0.46, 0.62), 'water', 0, 0.38);
    put(g, rod(0.5, 1), glass(), 0, 0.55).renderOrder = 2;
    times(2, (k) => put(g, rod(0.54, 0.1), 'steel', 0, k ? 1.08 : 0.05));
  },
  pump(g) {
    put(g, box(1.05, 0.12, 0.75), 'dark', 0, 0.06);
    put(g, disc(0.46, 0.4), 'blue', 0, 0.55);
    put(g, bar(0.13, 0.4), 'steel', 0.56, 0.55);
    put(g, rod(0.13, 0.34), 'steel', 0, 1.12);
    const w = spinner(g, 'z', 0, 0.55, 0.24);
    times(3, (k) => (put(w, box(0.56, 0.1, 0.07), 'brass').rotation.z = (k * Math.PI) / 3));
  },
  hose(g) {
    times(3, (k) => put(g, loop(0.48, 0.09), 'green', 0, 0.1 + k * 0.17));
    put(g, bar(0.085, 1.2), 'green', 0, 0.1, 0.46);
    times(2, (k) => put(g, bar(0.12, 0.26), 'brass', k ? 0.68 : -0.68, 0.12, 0.46));
  },
  nozzle(g) {
    put(g, bar(0.26, 0.62, 0.2), 'brass', -0.2, 0.32);
    put(g, bar(0.2, 0.52, 0.08), 'brass', 0.36, 0.32);
    put(g, bar(0.3, 0.16), 'black', -0.55, 0.32);
  },
  sensor(g) {
    times(2, (k) => put(g, box(0.11, 0.6, 0.06), 'steel', k ? 0.16 : -0.16, 0.3));
    put(g, box(0.7, 0.42, 0.42), 'cream', 0, 0.78);
    put(g, box(0.4, 0.2, 0.03), 'black', -0.06, 0.8, 0.21);
    glow(g, ball(0.06), 0x58e39a, 3).position.set(0.25, 0.9, 0.21);
  },
  fuse(g) {
    put(g, bar(0.02, 0.8), 'copper', 0, 0.32);
    put(g, bar(0.22, 0.8), glass(), 0, 0.32).renderOrder = 2;
    times(2, (k) => put(g, bar(0.25, 0.28), 'steel', k ? 0.5 : -0.5, 0.32));
  },
  outlet(g) {
    put(g, box(1, 1.05, 0.2), 'cream', 0, 0.54);
    times(4, (k) => {
      const [x, y] = [k % 2 ? 0.14 : -0.14, k < 2 ? 0.32 : 0.78];
      put(g, box(0.06, 0.2, 0.05), 'black', x, y, 0.1);
    });
  },
  plate(g) {
    put(g, box(1.45, 0.2, 1.15), 'dark', 0, 0.1);
    glow(g, rod(0.48, 0.06), 0x6b2410, 5).position.y = 0.23;
    const steam = Array.from({ length: 24 }, (_, k): [number, number, number] => [
      Math.sin(k / 3.2) * 0.13,
      0.32 + k * 0.042,
      0,
    ]);
    drawing(g, line(0.035, ...steam), 'cream'); // one curl
  },
  print(g) {
    put(g, box(1.45, 0.16, 1.15), 'steel', 0, 0.08);
    const [a, y] = [0.3, 0.2];
    drawing(g, line(0.045, [-a, y, a], [a, y, a], [a, y, -a], [-a, y, -a], [-a, y, a]), 'red');
  },
  screen(g) {
    put(g, box(1.4, 0.1, 0.85), 'steel', 0, 0.05, 0.12);
    const lid = new T.Group();
    lid.position.set(0, 0.08, -0.28);
    lid.rotation.x = -0.22;
    put(lid, box(1.4, 0.95, 0.07), 'dark', 0, 0.48);
    glow(lid, box(1.24, 0.78, 0.02), 0x3c78b8, 2.4).position.set(0, 0.49, 0.04);
    g.add(lid);
  },
  spool(g) {
    put(g, disc(0.34, 0.46), 'red', 0, 0.56);
    times(2, (k) => put(g, disc(0.55, 0.07), 'dark', 0, 0.56, k ? 0.26 : -0.26));
    put(g, disc(0.12, 0.62), 'cream', 0, 0.56);
  },
  speaker(g) {
    put(g, box(0.9, 1.15, 0.55), 'black', 0, 0.58);
    put(g, disc(0.3, 0.06), 'steel', 0, 0.4, 0.28);
    put(g, disc(0.13, 0.09), 'cream', 0, 0.4, 0.3);
    put(g, disc(0.14, 0.06), 'steel', 0, 0.9, 0.28);
  },
  /** Code gets a body too: a stack of punched cards. */
  card(g) {
    times(
      5,
      (k) =>
        (put(g, box(1.5, 0.05, 0.8, 0.02), 'cream', 0, 0.03 + k * 0.065).rotation.y = k * 0.03),
    );
    times(12, (k) => {
      const [x, z] = [-0.58 + (k % 6) * 0.23, ((k * 7) % 4) * 0.17 - 0.24];
      put(g, box(0.09, 0.02, 0.13, 0.01), 'black', x, 0.32, z).rotation.y = 0.12;
    });
  },
  /** Anything we do not know. Still a real object, never a blank. */
  box(g) {
    put(g, box(1.15, 0.75, 0.9, 0.08), 'cream', 0, 0.38);
    put(g, box(1.17, 0.13, 0.92), 'steel', 0, 0.38);
    times(2, (k) => put(g, rod(0.06, 0.05), 'brass', k ? 0.42 : -0.42, 0.77, 0.28));
  },
};

export function makePart(look: Look): T.Group {
  const g = new T.Group();
  KIT[look](g);
  return g;
}
