/**
 * shapes.ts
 * What it does: the few basic shapes that everything on the bench is built from.
 * Why it exists: a box with soft edges, a rod, a ring and a turned outline are enough for any
 * machine. There are no model files, so there is nothing to download and nothing to license.
 *
 * How to read it: put(group, shape, paint, x, y, z). x goes right, y goes up, z comes toward
 * you. A part is about 1.5 wide and stands on y = 0.
 */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glass, lamp, paint, type Paint } from './paint';

export type Shape = T.BufferGeometry;
type Point = [number, number, number];

/** One pane of glass is enough for every part. */
export const GLASS = glass();

export function put(
  g: T.Object3D,
  shape: Shape,
  look: Paint | T.Material,
  x = 0,
  y = 0,
  z = 0,
): T.Mesh {
  const mesh = new T.Mesh(shape, typeof look === 'string' ? paint(look) : look);
  mesh.position.set(x, y, z);
  mesh.castShadow = !mesh.material.transparent;
  mesh.receiveShadow = true;
  if (mesh.material.transparent) mesh.renderOrder = 2;
  g.add(mesh);
  return mesh;
}

const HALF = Math.PI / 2;

/**
 * How many flat faces make something this big look round. A small screw looks round with 16, and
 * a wheel needs more. Extra faces cost time and nobody can see them.
 */
const facesFor = (r: number, most = 56): number =>
  Math.min(most, Math.max(14, 4 * Math.round((10 + r * 72) / 4)));

export function box(w: number, h: number, d: number, r = 0.05): Shape {
  const soft = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  return new RoundedBoxGeometry(w, h, d, soft < 0.03 ? 1 : soft < 0.09 ? 2 : 4, soft);
}

/**
 * A shape turned on a wheel, like a clay pot. Points are [radius, height], from the bottom up.
 * Real edges are never perfectly sharp, so every rod below has a small slope at both ends. That
 * thin slope is what catches the light.
 */
export function turned(
  points: [number, number][],
  sides = facesFor(Math.max(...points.map(([r]) => r))),
): Shape {
  const shape = new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(Math.max(0.0001, r), y)),
    sides,
  );
  // Two points in the same place make faces with no area. Leave those out.
  const all = shape.index?.array ?? [];
  const bands = points.length - 1;
  const real = [...all].filter((_, n) => {
    const band = Math.floor(n / 6) % bands;
    const [a, b] = [points[band], points[band + 1]];
    return !a || !b || a[0] !== b[0] || a[1] !== b[1];
  });
  shape.setIndex(real);
  return shape;
}
/** A rod that stands up. `top` makes it a cone. */
export function rod(r: number, long: number, top = r, sides?: number): Shape {
  const [h, soft] = [long / 2, Math.min(0.025, r * 0.35, top * 0.35 + 0.001, long * 0.3)];
  // Points are doubled at the corners, so the flat ends stay flat when light is smoothed.
  const outline: [number, number][] = [
    [0, -h],
    [r - soft, -h],
    [r - soft, -h],
    [r, -h + soft],
    [r, -h + soft],
    [top, h - soft],
    [top, h - soft],
    [top - soft, h],
    [top - soft, h],
    [0, h],
  ];
  return turned(outline, sides);
}
/** A rod lying left to right. */
export const bar = (r: number, long: number, end = r, sides?: number): Shape =>
  rod(r, long, end, sides).rotateZ(-HALF);
/** A rod pointing at you, like a coin seen from the front. */
export const disc = (r: number, thick: number, sides?: number): Shape =>
  rod(r, thick, r, sides).rotateX(HALF);
export const ball = (r: number): Shape =>
  new T.SphereGeometry(r, facesFor(r, 40), Math.round(facesFor(r, 40) * 0.6));
/** A ring facing you. */
export const ring = (r: number, thick: number): Shape =>
  new T.TorusGeometry(r, thick, thick < 0.04 ? 8 : 14, facesFor(r + 0.1, 64));
/** A ring lying flat. */
export const loop = (r: number, thick: number): Shape => ring(r, thick).rotateX(HALF);

/** A bent rod through some points. */
export const line = (thick: number, ...at: Point[]): Shape =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(
      at.map((p) => new T.Vector3(...p)),
      false,
      'catmullrom',
      0.4,
    ),
    Math.min(400, at.length * 12),
    thick,
    thick < 0.03 ? 6 : thick < 0.06 ? 8 : 12,
  );

/** Cut an outline from a sheet. It faces you, and its middle is at z = 0. */
export function sheet(outline: T.Shape, thick: number, soft = 0.02): Shape {
  const depth = Math.max(0.001, thick - 2 * soft);
  return new T.ExtrudeGeometry(outline, {
    depth,
    bevelSize: soft,
    bevelThickness: soft,
    bevelSegments: 2,
    curveSegments: 12,
  }).translate(0, 0, -depth / 2);
}

/** An outline from points, with a round hole if you like. */
export function outline(points: [number, number][], hole = 0): T.Shape {
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  if (hole) s.holes.push(new T.Path().absarc(0, 0, hole, 0, 2 * Math.PI, true));
  return s;
}

/** A rectangle with round corners, around the middle. */
export function rounded(w: number, h: number, r: number): T.Shape {
  const [x, y] = [w / 2, h / 2];
  const s = new T.Shape().moveTo(-x + r, -y);
  s.lineTo(x - r, -y).absarc(x - r, -y + r, r, -HALF, 0, false);
  s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, HALF, false);
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, HALF, 2 * HALF, false);
  s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, 2 * HALF, 3 * HALF, false);
  return s;
}

/** A gear facing you. */
export function gear(r: number, teeth: number, thick: number, hole = r * 0.25): Shape {
  const points: [number, number][] = [];
  for (let k = 0; k < teeth; k++)
    for (const [turn, far] of [
      [0, 0.86],
      [0.22, 0.86],
      [0.34, 1],
      [0.66, 1],
      [0.78, 0.86],
    ] as const) {
      const a = ((k + turn) / teeth) * 2 * Math.PI;
      points.push([Math.cos(a) * r * far, Math.sin(a) * r * far]);
    }
  return sheet(outline(points, hole), thick, 0.012);
}

/** Repeat something n times. */
export const times = (n: number, f: (k: number) => void): void => {
  for (let k = 0; k < n; k++) f(k);
};

/** A screw head with a slot, seen from above. */
export function screw(g: T.Object3D, x: number, y: number, z: number, r = 0.05): void {
  put(g, rod(r, r * 0.7, r * 0.8, 20), 'steel', x, y, z);
  put(g, box(r * 1.5, r * 0.2, r * 0.3, 0.004), 'black', x, y + r * 0.32, z).rotation.y = x * 9 + z;
}

// ---------- coming to life ----------

/** What a shape does when the machine works. `time` is in seconds, and `on` goes from 0 to 1. */
export type Act = (time: number, on: number) => void;

/** Remember what to do when the machine works. scene/moments.ts finds these notes and runs them. */
export function whenAlive(g: T.Object3D, act: Act): void {
  g.userData.act = act;
}

/** This will be moved by something else, so fuse() below must leave it whole. */
export function moves<O extends T.Object3D>(o: O): O {
  o.userData.act ??= () => undefined;
  return o;
}

/** A light that comes on. It stays dark until the machine works. */
export function glow(g: T.Object3D, shape: Shape, color: number, strength: number): T.Mesh {
  const mesh = put(g, shape, lamp(color));
  const skin = mesh.material as T.MeshStandardMaterial;
  skin.color.multiplyScalar(0.35);
  whenAlive(mesh, (_, on) => (skin.emissiveIntensity = strength * on));
  return mesh;
}

/** A group that turns. `speed` is in turns for each second. */
export function spinner(
  g: T.Object3D,
  axis: 'x' | 'y' | 'z',
  [x, y, z]: Point,
  speed = 1,
): T.Group {
  const s = new T.Group();
  s.position.set(x, y, z);
  let [turned, before] = [0, 0];
  whenAlive(s, (time, on) => {
    turned += Math.min(0.1, Math.max(0, time - before)) * on; // so it speeds up, and slows down
    before = time;
    s.rotation[axis] = -turned * speed * 2 * Math.PI;
  });
  g.add(s);
  return s;
}

/** A line that draws itself, such as steam or melted plastic. */
export function drawing(g: T.Object3D, shape: Shape, look: Paint | T.Material): T.Mesh {
  const mesh = put(g, shape, look);
  const all = shape.index?.count ?? 0;
  whenAlive(mesh, (_, on) => {
    mesh.visible = on > 0.01;
    shape.setDrawRange(0, Math.floor((all * on) / 3) * 3);
  });
  mesh.visible = false;
  return mesh;
}

/**
 * Join all the still pieces that share a paint into one. A motor made of 20 pieces becomes 4, so
 * the graphics chip gets 4 orders and not 20. Anything that moves or glows stays separate.
 */
export function fuse(g: T.Object3D): void {
  const byPaint = new Map<string, { shapes: Shape[]; from: T.Mesh<Shape, T.Material> }>();
  const joined: T.Mesh[] = [];
  g.updateMatrixWorld(true);
  const back = g.matrixWorld.clone().invert();
  const visit = (o: T.Object3D): void => {
    for (const child of o.children) {
      if (child.userData.act && !(child instanceof T.Mesh)) {
        fuse(child);
        continue;
      }
      if (child instanceof T.Mesh && !child.userData.act) {
        const mesh = child as T.Mesh<Shape, T.Material>;
        const flat = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        flat.applyMatrix4(new T.Matrix4().multiplyMatrices(back, mesh.matrixWorld));
        flat.morphAttributes = {};
        const { material, castShadow, receiveShadow, renderOrder } = mesh;
        const key = [material.id, castShadow, receiveShadow, renderOrder].join();
        const same = byPaint.get(key) ?? { shapes: [], from: mesh };
        same.shapes.push(flat);
        byPaint.set(key, same);
        joined.push(mesh);
      }
      visit(child);
    }
  };
  visit(g);
  for (const mesh of joined) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for (const { shapes, from } of byPaint.values()) {
    const whole = mergeGeometries(shapes);
    shapes.forEach((s) => s.dispose());
    const mesh = new T.Mesh(whole, from.material);
    Object.assign(mesh, {
      castShadow: from.castShadow,
      receiveShadow: from.receiveShadow,
      renderOrder: from.renderOrder,
    });
    g.add(mesh);
  }
}
