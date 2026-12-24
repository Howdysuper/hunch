/**
 * machines/greenhouse.ts
 * What it does: builds a small greenhouse. When it works, the fan turns and the plants stand up
 * again.
 * Why it exists: this is the reward for the greenhouse case: wilted plants are the problem,
 * standing plants are the proof.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { dice } from '../paint';
import { ball, box, GLASS, line, put, sheet, times, whenAlive } from '../shapes';
import { makePart } from '../kit';
import { ramp, readout } from './common';

/** Seconds for one plant to stand up, and the wait before the next one starts. */
const STAND_UP = 1.6;
const NEXT_PLANT = 0.12;

/** A small greenhouse. When it works, the fan turns and the plants stand up again. */
export function greenhouse(g: T.Group): void {
  // Half the width, half the depth, the height of the walls and the height of the roof ridge.
  const [W, D, H, TOP] = [2.5, 1.6, 2.5, 3.7];
  // The wooden foot and the low white wall.
  put(g, box(2 * W + 0.4, 0.3, 2 * D + 0.4, 0.05), 'walnut', 0, 0.15);
  put(g, box(2 * W + 0.1, 0.5, 2 * D + 0.1, 0.04), 'white', 0, 0.5);
  // A white bar from point a to point b.
  const stick = (a: [number, number, number], b: [number, number, number], r = 0.055): void => {
    const [from, to] = [new T.Vector3(...a), new T.Vector3(...b)];
    const s = put(g, box(r * 2, from.distanceTo(to) + r, r * 2, 0.015), 'white');
    s.position.copy(from).lerp(to, 0.5);
    s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  };
  // A sheet of glass between four corners.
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
  // Five frames along the length, with glass between them. One roof pane is left open.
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
  // The long bars at the eaves and ridge, and the two end walls.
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
        const up = on * ramp(time, 0.5 + k * NEXT_PLANT, STAND_UP);
        plant.rotation.z = droop * (1 - up) + Math.sin(time * 1.7 + k) * 0.03 * on;
        plant.scale.setScalar(0.86 + 0.14 * up);
      });
      g.add(plant);
    });
  }
  // The fan and the soil sensor are the same parts that lie on the bench. The box on the front shows the soil reading.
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
