/**
 * flashlight.ts
 * What it does: the first machine anyone sees. It pulls apart along its length, like a drawing
 * in a repair manual, and it really lights up.
 * Why it exists: the other cases put loose parts on foam. This one shows a whole object.
 */
import * as T from 'three';
import { paint, type Paint } from './paint';
import {
  ball,
  bar,
  box,
  disc,
  fuse,
  gear,
  GLASS,
  glow,
  line,
  put,
  ring,
  screw,
  times,
  turned,
  type Shape,
} from './shapes';

/** One piece that slides: where it sits at home, and how far it moves when pulled apart. */
export interface Piece {
  g: T.Group;
  /** Which part of the case it belongs to: 0 batteries, 1 switch, 2 bulb. */
  part: number;
  home: number;
  /** Extra distance to the side and up, on top of the space between the labels. */
  out: number;
  up: number;
}

/** An outline turned around the long axis. Points are [along, radius]. */
const along = (...at: [number, number][]): Shape =>
  turned(
    at.map(([x, r]) => [r, x]),
    64,
  ).rotateZ(-Math.PI / 2);
const across = (shape: Shape): Shape => shape.rotateY(Math.PI / 2);

/** A thin wall that you can see from the inside too. */
function shell(look: Paint): T.Material {
  const m = paint(look).clone();
  m.side = T.DoubleSide;
  return m;
}

function batteries(g: T.Group): void {
  for (const x of [-0.62, 0.62]) {
    put(g, bar(0.33, 0.78), 'black', x - 0.18);
    put(g, bar(0.331, 0.36), 'copper', x + 0.385);
    put(g, bar(0.333, 0.03), 'white', x + 0.2);
    put(g, bar(0.27, 0.03), 'steel', x + 0.575);
    put(g, bar(0.1, 0.1, 0.09), 'steel', x + 0.62);
    put(g, bar(0.3, 0.02), 'steel', x - 0.58);
    // A plus and a minus, so you can see which way they go in.
    put(g, box(0.15, 0.012, 0.04, 0.004), 'white', x + 0.04, 0.326);
    put(g, box(0.04, 0.012, 0.15, 0.004), 'white', x + 0.04, 0.322);
    put(g, box(0.04, 0.012, 0.15, 0.004), 'white', x - 0.44, 0.322);
  }
}

/** The end cap, with the spring that pushes the batteries forward. */
function cap(g: T.Group): void {
  put(g, along([-0.24, 0], [-0.24, 0.36], [-0.2, 0.42], [-0.16, 0.42]), 'dark');
  put(g, across(gear(0.485, 40, 0.24, 0.1)), 'dark', -0.02);
  put(g, across(ring(0.45, 0.025)), 'brass', 0.12);
  times(4, (k) => put(g, across(ring(0.405, 0.018)), 'iron', 0.15 + k * 0.045));
  put(g, bar(0.4, 0.2), 'iron', 0.2);
  const coil = Array.from({ length: 90 }, (_, k): [number, number, number] => {
    const r = 0.25 - k * 0.0011;
    return [0.28 + k * 0.0042, Math.cos(k * 0.45) * r, Math.sin(k * 0.45) * r];
  });
  put(g, line(0.02, ...coil), 'chrome');
}

/** The body, with a grip cut into it and the red button. */
function barrel(g: T.Group): void {
  const wall: [number, number][] = [
    [-1.5, 0.39],
    [-1.5, 0.45],
    [-1.46, 0.475],
    [-1.3, 0.475],
    [-1.27, 0.445],
    [-1.2, 0.445],
    [0.32, 0.445],
    [0.36, 0.475],
    [1.18, 0.475],
    [1.24, 0.5],
    [1.44, 0.5],
    [1.5, 0.47],
    [1.5, 0.4],
  ];
  put(g, along(...wall.flatMap((p) => [p, p])), shell('dark'));
  // The grip is a pattern of small diamonds. It keeps the flashlight from slipping.
  times(12, (row) =>
    times(30, (k) => {
      const a = ((k + (row % 2) / 2) / 30) * 2 * Math.PI;
      const x = -1.14 + row * 0.125;
      const stud = put(
        g,
        box(0.075, 0.03, 0.075, 0.01),
        'dark',
        x,
        Math.cos(a) * 0.447,
        Math.sin(a) * 0.447,
      );
      stud.rotation.set(a, Math.PI / 4, 0, 'XYZ');
    }),
  );
  put(g, across(ring(0.462, 0.028)), 'brass', -1.4);
  put(g, across(ring(0.49, 0.024)), 'brass', 1.21);
  put(g, box(0.72, 0.1, 0.36, 0.05), 'steel', 0.78, 0.475);
  put(g, box(0.4, 0.17, 0.25, 0.08), 'red', 0.8, 0.54);
  times(4, (k) => put(g, box(0.02, 0.02, 0.18, 0.006), 'black', 0.71 + k * 0.06, 0.627));
  times(2, (k) => screw(g, k ? 1.08 : 0.48, 0.53, 0, 0.04));
}

function bulb(g: T.Group): void {
  const thread = Array.from({ length: 21 }, (_, k): [number, number] => [
    -0.32 + k * 0.016,
    0.172 + Math.sin(k * 1.55) * 0.012,
  ]);
  put(g, along([-0.38, 0.07], [-0.35, 0.15], ...thread, [0.02, 0.21], [0.05, 0.2]), 'brass');
  put(g, bar(0.075, 0.09), 'steel', -0.41);
  put(g, bar(0.05, 0.16, 0.03), 'white', 0.08);
  times(2, (k) =>
    put(
      g,
      line(0.008, [0.12, 0, 0], [0.2, k ? 0.05 : -0.05, 0], [0.27, k ? 0.07 : -0.07, 0]),
      'steel',
    ),
  );
  const wire = Array.from({ length: 30 }, (_, k): [number, number, number] => [
    0.27 + Math.sin((k / 29) * Math.PI) * 0.035,
    -0.07 + (k / 29) * 0.14,
    Math.cos(k * 1.7) * 0.01,
  ]);
  glow(g, line(0.009, ...wire), 0xffd08a, 90);
  put(
    g,
    along(
      [0.04, 0.17],
      [0.1, 0.235],
      [0.2, 0.27],
      [0.32, 0.255],
      [0.42, 0.18],
      [0.47, 0.08],
      [0.48, 0],
    ),
    GLASS,
  );
}

function head(g: T.Group): void {
  const mirror = shell('mirror');
  const bowl = Array.from({ length: 24 }, (_, k): [number, number] => {
    const r = 0.17 + (k / 23) * 0.59;
    return [-0.36 + r * r * 1.22, r]; // this curve sends the light straight ahead
  });
  put(g, along(...bowl), mirror);
  const wall: [number, number][] = [
    [-0.56, 0.4],
    [-0.56, 0.5],
    [-0.5, 0.52],
    [-0.4, 0.52],
    [-0.02, 0.77],
    [0.06, 0.8],
    [0.34, 0.8],
    [0.4, 0.84],
    [0.5, 0.84],
    [0.54, 0.8],
    [0.54, 0.75],
  ];
  put(g, along(...wall.flatMap((p) => [p, p])), shell('dark'));
  times(24, (k) => {
    const a = (k / 24) * 2 * Math.PI;
    const rib = put(
      g,
      box(0.18, 0.05, 0.09, 0.015),
      'dark',
      0.2,
      Math.cos(a) * 0.815,
      Math.sin(a) * 0.815,
    );
    rib.rotation.x = a;
  });
  put(g, across(ring(0.775, 0.03)), 'brass', 0.53);
  put(g, across(disc(0.77, 0.03)), GLASS, 0.47).renderOrder = 3;
  put(g, across(ball(0.77).scale(1, 1, 0.12)), GLASS, 0.47).renderOrder = 3;
}

const piece = (make: (g: T.Group) => void): T.Group => {
  const g = new T.Group();
  make(g);
  fuse(g);
  return g;
};

export const makePieces = (): Piece[] => [
  { g: piece(cap), part: 0, home: -1.7, out: -1.4, up: 0 },
  { g: piece(batteries), part: 0, home: -0.15, out: 0.3, up: 0 },
  { g: piece(barrel), part: 1, home: 0, out: 0, up: 0.3 },
  { g: piece(bulb), part: 2, home: 1.42, out: -0.62, up: 0 },
  { g: piece(head), part: 2, home: 1.78, out: 0.68, up: 0 },
];

/** The light you can see in the air: brightest near the lens, and fading at its edges. */
export function makeBeam(long = 16, wide = 4.6): { mesh: T.Mesh; set: (on: number) => void } {
  const shape = new T.CylinderGeometry(0.74, wide, long, 72, 1, true).translate(0, -long / 2, 0);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { on: { value: 0 } },
    vertexShader: `varying float away; varying vec3 n; varying vec3 eye;
      void main() {
        away = -position.y / ${long.toFixed(1)};
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        n = normalMatrix * normal;
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform float on; varying float away; varying vec3 n; varying vec3 eye;
      void main() {
        float edge = pow(abs(dot(normalize(n), normalize(eye))), 2.2);
        gl_FragColor = vec4(1.0, 0.84, 0.56, 1.0) * on * 0.34 * edge * pow(1.0 - away, 1.7);
      }`,
  });
  const mesh = new T.Mesh(shape, material);
  mesh.rotation.z = Math.PI / 2; // point it along the flashlight
  mesh.renderOrder = 4;
  mesh.visible = false;
  return {
    mesh,
    set: (on) => {
      mesh.visible = on > 0.01;
      material.uniforms.on = { value: on };
    },
  };
}
