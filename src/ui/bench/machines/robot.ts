/**
 * machines/robot.ts
 * What it does: builds the school robot. When it works, it drives forward, waves its arm, and
 * drives back.
 * Why it exists: this is the reward for the robot case: the thing you fixed works again.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import type { Paint } from '../paint';
import {
  bar,
  box,
  disc,
  glow,
  line,
  moves,
  outline,
  put,
  ring,
  rounded,
  sheet,
  times,
  whenAlive,
} from '../shapes';
import { makePart } from '../kit';
import { HALF } from './common';

/** Radius of a wheel, in bench units. */
const WHEEL = 0.78;
/** How far it drives each way, in units, and how fast it swings back and forth. */
const REACH = 1.1;
const PACE = 1.15;
/** Headlamps are meant to dazzle a little in the dim room. */
const HEADLAMP_GLOW = 12;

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
  // The tire and its 22 tread blocks. Sizes are shares of the radius r.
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
  // The hub, a shiny rim, five holes and the axle nut.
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
export function robot(g: T.Group): void {
  const car = new T.Group();
  g.add(car);
  /** Radius of a wheel. It also turns distance driven into wheel turns. */
  const R = WHEEL;
  // Four wheels. Each pair is [x, z] on the ground.
  const wheels = [
    [-1.45, 1.35],
    [1.45, 1.35],
    [-1.45, -1.35],
    [1.45, -1.35],
  ].map(([x = 0, z = 0]) => wheel(car, x, R, z, R, 'yellow'));
  // The frame: two long rails on each side, joined by short teal posts, then the floor plate.
  for (const z of [1, -1]) {
    beam(car, 4.4, 'steel', 0, 0.82, z * 0.98);
    beam(car, 4.4, 'steel', 0, 1.5, z * 0.98);
    times(3, (k) => put(car, box(0.16, 0.72, 0.08, 0.02), 'teal', (k - 1) * 1.7, 1.16, z * 0.99));
  }
  put(car, sheet(rounded(4.2, 1.9, 0.12), 0.07).rotateX(-HALF), 'dark', 0, 0.98, 0);
  times(3, (k) => put(car, bar(0.07, 0.06), 'brass', (k - 1) * 1.7, 0.82, 1.08));
  // The battery and the hub are the same parts that lie on the bench.
  const battery = makePart('battery');
  battery.position.set(-1.2, 1.02, 0);
  battery.scale.setScalar(0.95);
  const hub = makePart('hub');
  hub.position.set(0.5, 1.02, 0.1);
  hub.scale.setScalar(0.85);
  car.add(battery, hub);
  // Three loose wires.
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
    glow(car, bar(0.12, 0.04), 0xfff0c8, HEADLAMP_GLOW).position.set(2.3, 1.2, z);
  }
  // Drive out and back, shake a little like a real drivetrain,
  // and wave the arm. Angles are in radians.
  whenAlive(car, (time, on) => {
    const there = REACH * Math.sin(Math.min(time, 1e3) * PACE) * on;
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
