/**
 * machines/laptop.ts
 * What it does: builds the laptop, its router and a phone. When it works, a page loads.
 * Why it exists: this is the reward for the internet case. The phone worked all along, which is
 * part of the story.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { lamp } from '../paint';
import { bar, box, glow, put, rounded, sheet, times, whenAlive } from '../shapes';
import { HALF, ramp, SCREEN_GREEN } from './common';

/** Seconds. The first block of the page shows at `from`, each next one `gap` later. */
const PAGE = { from: 0.7, gap: 0.16, fade: 0.35 };

/** A laptop, and the router next to it. When it works, a page loads. */
export function laptop(g: T.Group): void {
  const pc = new T.Group();
  pc.position.set(-0.5, 0, 0.6);
  pc.rotation.y = 0.12;
  g.add(pc);
  // The base: keyboard tray, 56 keys in 4 rows, space bar and touch pad.
  put(pc, sheet(rounded(4.6, 3, 0.2), 0.16, 0.04).rotateX(-HALF), 'steel', 0, 0.1);
  put(pc, sheet(rounded(4.1, 1.45, 0.06), 0.02, 0.005).rotateX(-HALF), 'iron', 0, 0.185, -0.42);
  times(56, (k) => {
    const [col, row] = [k % 14, Math.floor(k / 14)];
    put(pc, box(0.25, 0.05, 0.28, 0.03), 'black', -1.86 + col * 0.286, 0.21, -0.95 + row * 0.335);
  });
  put(pc, box(1.5, 0.05, 0.28, 0.03), 'black', 0, 0.21, 0.22);
  put(pc, sheet(rounded(1.4, 0.86, 0.06), 0.02, 0.006).rotateX(-HALF), 'iron', 0, 0.183, 0.92);
  // The lid on its hinge, leaning back.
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
  // Each row is one block of the page: x, y, width, height and color.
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
      const here = on * ramp(time, PAGE.from + k * PAGE.gap, PAGE.fade);
      block.visible = here > 0.01;
      block.scale.set(0.9 + 0.1 * here, here, 1);
      skin.emissiveIntensity = 0.95 * here;
    });
  });
  // The router: a flat box, two antennas and five lights.
  const box3 = new T.Group();
  box3.position.set(3.1, 0, -0.9);
  box3.rotation.y = -0.35;
  put(box3, box(1.7, 0.4, 1.2, 0.12), 'white', 0, 0.24);
  put(box3, box(1.72, 0.05, 1.22, 0.02), 'dark', 0, 0.12);
  for (const x of [-0.6, 0.6]) {
    const stick = put(box3, box(0.14, 1.7, 0.07, 0.03), 'white', x, 1.2, -0.5);
    stick.rotation.z = -x * 0.22;
  }
  // The first two lights stay on. The others blink as data moves.
  times(5, (k) => {
    const dot = glow(box3, box(0.1, 0.05, 0.03, 0.01), SCREEN_GREEN, 6);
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
