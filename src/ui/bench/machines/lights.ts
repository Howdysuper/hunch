/**
 * machines/lights.ts
 * What it does: builds a string of eight bulbs between two posts. When it works, they come on one
 * after another.
 * Why it exists: this is the reward for the string-light case. Half are lit while broken, so you
 * can see which half is dead.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { ball, line, loop, put, rod, turned, whenAlive } from '../shapes';
import { ramp } from './common';

/** How many bulbs still glow while the string is broken, and how weakly. */
const STILL_LIT = 4;
const DIM_GLOW = 1.5;
/** Brightness of a working bulb, and of the light it throws on the room. */
const BULB_GLOW = 4.2;
const THROWN = 16;
/** Seconds between one bulb coming on and the next. */
const NEXT_BULB = 0.13;

/** A string of eight bulbs between two posts. When it works, they come on one after another. */
export function lights(g: T.Group): void {
  const colors = [0xff3b24, 0xffb52e, 0x35c96b, 0x3b8cff, 0xff4fa0, 0xffd43b, 0x2fd6c8, 0xff6a2b];
  // Two posts, each with a heavy foot and a brass knob on top.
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
  // The height of the wire at x: 4.1 at the posts, hanging 1.5 lower in the middle.
  const sag = (x: number): number => 4.1 - 1.5 * (1 - (x / 3.5) ** 2);
  const path = Array.from({ length: 29 }, (_, k): [number, number, number] => {
    const x = -3.5 + k * 0.25;
    return [x, sag(x), 0];
  });
  // Two green wires, the second twisted round the first.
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
  // Eight bulbs, evenly spaced, each with a socket. Only every second one casts real light, which saves work.
  colors.forEach((color, k) => {
    const x = -3.06 + k * 0.874;
    const y = sag(x);
    put(g, rod(0.13, 0.3, 0.12, 24), 'green', x, y - 0.16);
    put(g, loop(0.13, 0.02), 'green', x, y - 0.29);
    const skin = new T.MeshPhysicalMaterial({
      name: `bulb ${k}`,
      color: new T.Color(color).multiplyScalar(0.45),
      emissive: color,
      emissiveIntensity: k < STILL_LIT ? DIM_GLOW : 0,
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
      const lit = on * ramp(time, 0.25 + k * NEXT_BULB, 0.2);
      const twinkle = 1 + 0.18 * Math.sin(time * 3 + k * 1.9);
      skin.emissiveIntensity = Math.max(k < STILL_LIT ? DIM_GLOW : 0, BULB_GLOW * lit * twinkle);
      shine.intensity = THROWN * lit * twinkle;
      glassy.rotation.z = Math.sin(time * 1.3 + k) * 0.05 * on;
    });
  });
}
