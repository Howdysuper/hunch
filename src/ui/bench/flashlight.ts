/**
 * flashlight.ts
 * What it does: the one machine modeled by hand. It pulls apart along its length, like a
 * drawing in a repair manual, and it really lights up.
 * Why it exists: it is the first thing anyone sees.
 */
import * as T from 'three';
import { ball, bar, box, glass, glow, line, paint, put, ring } from './kit';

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

/** Turn an outline around the long axis, like a potter's wheel. Points are [along, radius]. */
const turned = (...at: [number, number][]): T.BufferGeometry =>
  new T.LatheGeometry(
    at.map(([x, r]) => new T.Vector2(r, x)),
    56,
  ).rotateZ(-Math.PI / 2);

const across = (shape: T.BufferGeometry): T.BufferGeometry => shape.rotateY(Math.PI / 2);

function shell(): T.MeshStandardMaterial {
  const m = paint('dark');
  m.side = T.DoubleSide;
  return m;
}

function batteries(): T.Group {
  const g = new T.Group();
  for (const x of [-0.62, 0.62]) {
    put(g, bar(0.33, 0.8), 'black', x - 0.17);
    put(g, bar(0.331, 0.34), 'copper', x + 0.4);
    put(g, bar(0.11, 0.1), 'steel', x + 0.61);
  }
  return g;
}

/** The end cap, with the spring that pushes the batteries forward. */
function cap(): T.Group {
  const g = new T.Group();
  put(g, bar(0.47, 0.4), 'dark');
  for (let k = 0; k < 4; k++) put(g, across(ring(0.47, 0.025)), 'steel', -0.14 + k * 0.09);
  const coil = Array.from({ length: 34 }, (_, k): [number, number, number] => [
    0.2 + k * 0.011,
    Math.cos(k * 1.1) * 0.2,
    Math.sin(k * 1.1) * 0.2,
  ]);
  put(g, line(0.02, ...coil), 'steel');
  return g;
}

/** The body, with ridges to grip and the red button. */
function barrel(): T.Group {
  const g = new T.Group();
  const outline = Array.from({ length: 90 }, (_, k): [number, number] => {
    const along = k / 89;
    const ridge = along > 0.1 && along < 0.6 ? Math.abs(Math.sin(k * 0.8)) * 0.035 : 0;
    return [along * 3 - 1.5, 0.45 + ridge + Math.max(0, along - 0.9) * 0.6];
  });
  put(g, turned(...outline), shell());
  put(g, across(ring(0.47, 0.035)), 'brass', -1.47);
  put(g, box(0.62, 0.12, 0.34), 'steel', 0.7, 0.46);
  put(g, box(0.36, 0.16, 0.24, 0.08), 'red', 0.7, 0.54);
  return g;
}

function bulb(): T.Group {
  const g = new T.Group();
  put(g, bar(0.18, 0.36), 'brass', -0.2);
  put(g, bar(0.09, 0.1), 'steel', -0.42);
  glow(g, across(ring(0.09, 0.024)), 0xffd48a, 10).position.x = 0.16;
  put(g, ball(0.27), glass(), 0.16).renderOrder = 2;
  return g;
}

function head(): T.Group {
  const g = new T.Group();
  const mirror = paint('mirror');
  mirror.side = T.DoubleSide;
  put(g, turned([-0.4, 0.2], [-0.32, 0.4], [-0.15, 0.56], [0.1, 0.68], [0.36, 0.76]), mirror);
  put(g, turned([-0.5, 0.5], [-0.36, 0.56], [-0.05, 0.78], [0.4, 0.84]), shell());
  put(g, across(ring(0.81, 0.05)), 'steel', 0.4);
  put(g, bar(0.78, 0.04), glass(), 0.38).renderOrder = 3;
  return g;
}

export const makePieces = (): Piece[] => [
  { g: cap(), part: 0, home: -1.7, out: -1.35, up: 0 },
  { g: batteries(), part: 0, home: -0.15, out: 0.25, up: 0 },
  { g: barrel(), part: 1, home: 0, out: 0, up: 0.3 },
  { g: bulb(), part: 2, home: 1.5, out: -0.62, up: 0 },
  { g: head(), part: 2, home: 1.72, out: 0.62, up: 0 },
];

/** The light you can see in the air: brightest near the lens, and fading at its edges. */
export function makeBeam(): { mesh: T.Mesh; set: (on: number) => void } {
  const long = 9;
  const shape = new T.ConeGeometry(2.9, long, 56, 1, true).translate(0, -long / 2, 0);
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
        float edge = pow(abs(dot(normalize(n), normalize(eye))), 1.7);
        gl_FragColor = vec4(1.0, 0.86, 0.6, on * 0.55 * edge * pow(1.0 - away, 1.5));
      }`,
  });
  const mesh = new T.Mesh(shape, material);
  mesh.rotation.z = Math.PI / 2; // point it along the flashlight
  return { mesh, set: (on) => (material.uniforms.on = { value: on }) };
}
