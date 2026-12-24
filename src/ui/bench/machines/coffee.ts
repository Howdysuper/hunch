/**
 * machines/coffee.ts
 * What it does: builds the coffee maker. When it works, the plate heats up, the pot fills, and it
 * steams.
 * Why it exists: this is the reward for the coffee case: heat, coffee and steam all show it works.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { dice, drawn } from '../paint';
import { box, GLASS, glow, line, loop, put, ring, rod, times, turned, whenAlive } from '../shapes';
import { sticker } from '../kit';
import { HALF, ramp, readout, SCREEN_GREEN } from './common';

/** Seconds. The pot starts to fill at `from`, and takes `long` to get full. */
const FILL = { from: 0.4, long: 7 };
/** Seconds. The stream runs only between these two times, so it stops when the pot is full. */
const POUR = { from: 0.5, to: 8.5 };
/** Brightness of the hot plate. */
const PLATE_GLOW = 5;
/** Lives of one steam puff in each second. */
const PUFF_RATE = 0.28;

/** A coffee maker. When it works, the plate heats up, the pot fills, and it steams. */
export function coffee(g: T.Group): void {
  // The red body: base, back and top, then the dark back wall and two chrome trims.
  put(g, box(3.2, 0.5, 3, 0.16), 'red', 0, 0.25);
  put(g, box(3.1, 4.4, 1, 0.16), 'red', 0, 2.3, -1);
  put(g, box(3.2, 1.25, 2.9, 0.2), 'red', 0, 4.35);
  put(g, box(2.7, 2.9, 0.06, 0.03), 'dark', 0, 2.1, -0.49);
  put(g, box(3.22, 0.06, 2.92, 0.02), 'chrome', 0, 3.75);
  put(g, box(3.22, 0.05, 3.02, 0.02), 'chrome', 0, 0.42);
  put(
    g,
    // The filter cone over the pot, then the hot plate with its four glowing rings.
    turned([
      [0.12, 0],
      [0.55, 0.1],
      [0.9, 0.55],
      [0.92, 0.62],
    ]),
    'black',
    0,
    3.15,
    0.25,
  );
  put(g, rod(1.02, 0.06), 'chrome', 0, 0.52, 0.25);
  put(g, rod(0.95, 0.05), 'black', 0, 0.55, 0.25);
  times(4, (k) =>
    glow(g, loop(0.28 + k * 0.2, 0.035), 0xff5a1f, PLATE_GLOW).position.set(0, 0.575, 0.25),
  );

  // The front panel: a clock, a switch and a lamp.
  put(g, box(1.7, 0.7, 0.06, 0.05), 'black', -0.45, 4.4, 1.45);
  readout(g, '7:04', 1.4, 0.5, '#ff9d4d').position.set(-0.45, 4.4, 1.49);
  put(g, box(0.42, 0.62, 0.1, 0.05), 'chrome', 0.95, 4.4, 1.44);
  put(g, box(0.3, 0.46, 0.14, 0.05), 'black', 0.95, 4.4, 1.48).rotation.x = -0.16;
  glow(g, box(0.16, 0.05, 0.02, 0.01), SCREEN_GREEN, 5).position.set(0.95, 4.55, 1.57);

  // The glass pot.
  const pot = new T.Group();
  pot.position.set(0, 0.6, 0.25);
  g.add(pot);
  put(
    pot,
    // The glass, drawn as [radius, height].
    turned([
      [0, 0.02],
      [0.82, 0.02],
      [0.92, 0.12],
      [1.02, 0.6],
      [0.98, 1.15],
      [0.72, 1.75],
      [0.7, 1.85],
    ]),
    GLASS,
  );
  // The lid, a chrome band, the knob, the handle and four level marks.
  put(pot, rod(0.76, 0.16), 'black', 0, 1.88);
  put(pot, ring(0.74, 0.045).rotateX(HALF), 'chrome', 0, 1.76);
  put(pot, rod(0.09, 0.16, 0.12), 'black', 0, 2.02);
  put(
    pot,
    line(
      0.1,
      [0.72, 1.72, 0.2],
      [1.25, 1.75, 0.45],
      [1.4, 1.2, 0.5],
      [1.25, 0.6, 0.42],
      [1, 0.5, 0.3],
    ),
    'black',
  );
  times(4, (k) =>
    put(pot, box(0.2, 0.025, 0.01, 0.004), 'white', -0.3, 0.35 + k * 0.28, 0.97 - k * 0.045),
  );
  // The coffee. It rises inside the pot.
  const drink = new T.MeshPhysicalMaterial({ name: 'coffee', color: 0x2a1006, roughness: 0.08 });
  const level = put(
    pot,
    turned([
      [0, 0.05],
      [0.8, 0.05],
      [0.89, 0.14],
      [0.98, 0.6],
      [0.95, 1.1],
      [0, 1.1],
    ]),
    drink,
  );
  whenAlive(level, (time, on) => {
    level.scale.set(1, 0.06 + 0.94 * on * ramp(time, FILL.from, FILL.long), 1);
  });
  // The thin stream that falls from the filter while the pot fills.
  const stream = put(g, rod(0.035, 1, 0.035, 12), drink, 0, 0, 0.25);
  whenAlive(stream, (time, on) => {
    const flows = on > 0.5 && time > POUR.from && time < POUR.to;
    stream.visible = flows;
    const low = 0.7 + ramp(time, FILL.from, FILL.long) * 1.05;
    stream.scale.y = 3.2 - low;
    stream.position.y = (3.2 + low) / 2;
  });
  steam(g, 0, 3, 1.5, 0.9);
  sticker(g, 'HOT', [0.5, 0.2], [1.1, 0.3, 1.505], ['#d0391d', '#f4f3ee']).rotation.x = HALF;
}

/** Curls of steam that rise, fade and start again. */
function steam(g: T.Object3D, x: number, y: number, z: number, wide: number): void {
  // A soft round dot: every puff of steam uses it.
  const map = drawn(128, 128, (c) => {
    const soft = c.createRadialGradient(64, 64, 2, 64, 64, 62);
    soft.addColorStop(0, 'rgba(255,255,255,.55)');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = soft;
    c.fillRect(0, 0, 128, 128);
  });
  const next = dice(4);
  // Twelve puffs, each starting at its own moment. dice() gives the same numbers every time.
  times(12, (k) => {
    const skin = new T.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
    const puff = new T.Sprite(skin);
    puff.renderOrder = 5;
    const [side, late] = [next() - 0.5, next()];
    whenAlive(puff, (time, on) => {
      const life = (time * PUFF_RATE + late) % 1;
      const shown = on * ramp(time, 1, 2) * Math.sin(life * Math.PI);
      puff.visible = shown > 0.01;
      skin.opacity = shown * 0.2;
      puff.position.set(
        x + side * wide + Math.sin(life * 5 + k) * 0.16,
        y + life * 2.4,
        z + side * 0.3,
      );
      puff.scale.setScalar(0.5 + life * 1.3);
    });
    g.add(puff);
  });
}
