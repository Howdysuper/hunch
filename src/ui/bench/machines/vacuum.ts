/**
 * machines/vacuum.ts
 * What it does: builds the vacuum cleaner. When it works, the brush spins and the crumbs on the
 * rug fly into it.
 * Why it exists: this is the reward for the vacuum case: the note said that it does not pick up,
 * and now you watch the rug get clean.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { dice } from '../paint';
import {
  ball,
  bar,
  box,
  disc,
  glow,
  line,
  put,
  ring,
  rod,
  times,
  turned,
  whenAlive,
} from '../shapes';
import { makePart } from '../kit';
import { HALF, ramp, SCREEN_GREEN } from './common';

/** How many crumbs lie on the rug. Enough to look dirty, few enough to count as quick to draw. */
const CRUMBS = 46;
/** Seconds. A crumb takes this long to reach the brush, and the last one leaves this late. */
const FLIGHT = 0.7;
const LAST_CRUMB = 4.5;
/** Rings along the hose. They make it look like it can bend. */
const HOSE_RINGS = 34;
/** Where the brush head stands on the rug, and the way it faces. */
const HEAD = new T.Vector3(-1.75, 0.08, 0.75);
const HEAD_TURN = 0.45;

/** A vacuum cleaner. When it works, the brush spins and the crumbs on the rug fly into it. */
export function vacuum(g: T.Group): void {
  // The rug, with a white band at each end.
  put(g, box(3.2, 0.06, 3, 0.02), 'blue', -1.5, 0.03, 0.5);
  for (const x of [-2.9, -0.1]) put(g, box(0.16, 0.012, 3, 0.002), 'white', x, 0.064, 0.5);

  body(g);

  // The hose goes from the front of the body up to the hand grip. Rings show that it can bend.
  const path = new T.CatmullRomCurve3(
    [
      [0.25, 0.95, -0.3],
      [-0.35, 1.05, -0.45],
      [-0.75, 1.9, -0.6],
      [-0.6, 3, -0.75],
      [-0.95, 3.55, -0.75],
      [-1.2, 3.3, -0.66],
    ].map((p) => new T.Vector3(...p)),
  );
  put(g, new T.TubeGeometry(path, 90, 0.12, 12), 'dark');
  times(HOSE_RINGS, (k) => {
    const at = (k + 0.5) / HOSE_RINGS;
    const r = put(g, ring(0.125, 0.022), 'black');
    r.position.copy(path.getPointAt(at));
    r.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.getTangentAt(at));
  });

  // The brush head is the same part that lies on the bench. The wand runs from the grip down to it.
  const head = makePart('brush');
  head.position.copy(HEAD);
  head.rotation.y = HEAD_TURN;
  g.add(head);
  const neck = new T.Vector3(0, 0.66, -0.64).applyAxisAngle(new T.Vector3(0, 1, 0), HEAD_TURN);
  const [low, high] = [neck.add(HEAD), path.getPointAt(1)];
  const wand = put(g, rod(0.085, low.distanceTo(high)), 'chrome');
  wand.position.copy(low).lerp(high, 0.5);
  wand.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), high.clone().sub(low).normalize());
  const grip = put(g, rod(0.13, 0.6), 'black');
  grip.position.copy(high).lerp(low, 0.08);
  grip.quaternion.copy(wand.quaternion);

  crumbs(g);
}

/** The red body on two big wheels, with a handle, a light and a cord. */
function body(g: T.Group): void {
  put(
    g,
    // Drawn as [radius, place along its length], and then laid on its side.
    turned([
      [0, -1.15],
      [0.34, -1.13],
      [0.6, -0.98],
      [0.76, -0.62],
      [0.8, -0.1],
      [0.78, 0.45],
      [0.62, 0.92],
      [0.36, 1.12],
      [0, 1.16],
    ]).rotateZ(-HALF),
    'red',
    1.3,
    0.98,
    -0.3,
  );
  // The black band where it opens, two chrome lines, and the socket for the hose.
  put(g, bar(0.82, 0.2), 'black', 1.15, 0.98, -0.3);
  for (const x of [1.03, 1.27]) put(g, bar(0.83, 0.03), 'chrome', x, 0.98, -0.3);
  put(g, bar(0.2, 0.3), 'black', 0.22, 0.96, -0.3);
  // The handle, the power button and its light.
  put(
    g,
    line(0.07, [0.75, 1.7, -0.3], [0.95, 2.02, -0.3], [1.5, 2.02, -0.3], [1.7, 1.68, -0.3]),
    'black',
  );
  put(g, rod(0.16, 0.12), 'steel', 2, 1.6, -0.3).rotation.z = -0.5;
  glow(g, ball(0.05), SCREEN_GREEN, 5).position.set(1.85, 1.74, -0.12);
  // Two big wheels at the back and a small one at the front.
  for (const z of [-1.08, 0.48]) {
    put(g, disc(0.56, 0.2), 'rubber', 1.75, 0.56, z);
    put(g, disc(0.34, 0.24), 'steel', 1.75, 0.56, z);
    put(g, disc(0.1, 0.28), 'red', 1.75, 0.56, z);
  }
  put(g, disc(0.16, 0.16), 'rubber', 0.55, 0.16, -0.3);
  put(g, box(0.16, 0.3, 0.2, 0.04), 'dark', 0.55, 0.3, -0.3);
  // The cord on the floor behind it.
  put(
    g,
    line(
      0.04,
      [2.4, 0.8, -0.3],
      [2.75, 0.2, -0.2],
      [2.6, 0.05, 0.4],
      [2.2, 0.05, 0.9],
      [2.7, 0.05, 1.4],
    ),
    'black',
  );
}

/** Crumbs on the rug. Each one waits its turn, then flies into the brush head and is gone. */
function crumbs(g: T.Group): void {
  const next = dice(21);
  const mouth = new T.Vector3(HEAD.x + 0.1, 0.16, HEAD.z + 0.25);
  const shape = box(0.07, 0.05, 0.06, 0.015);
  times(CRUMBS, (k) => {
    const home = new T.Vector3(-2.75 + next() * 2.5, 0.085, -0.75 + next() * 2.6);
    const crumb = put(g, shape, k % 3 ? 'cream' : 'walnut', home.x, home.y, home.z);
    crumb.rotation.y = next() * 6;
    // The nearest crumbs go first.
    const wait = 0.4 + (home.distanceTo(mouth) / 2.6) * (LAST_CRUMB - 0.4);
    whenAlive(crumb, (time, on) => {
      const gone = on * ramp(time, wait, FLIGHT);
      crumb.position.copy(home).lerp(mouth, gone * gone);
      crumb.visible = gone < 0.97;
    });
  });
}
