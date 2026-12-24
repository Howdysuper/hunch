/**
 * machines/program.ts
 * What it does: builds an old computer with a receipt printer. When it works, the right total
 * comes out.
 * Why it exists: the code case needs a body you can watch: a wrong answer on the screen turns into
 * a right one on paper.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { drawn, lamp, WORDS_FONT } from '../paint';
import { ball, box, glow, put, rounded, screw, sheet, times, whenAlive } from '../shapes';
import { chip, knob } from '../kit';
import { HALF, ramp, SCREEN_GREEN } from './common';

/** The total the broken program prints, and the one it should. */
const WRONG = '$19.76';
const RIGHT = '$21.95';
/** The receipt starts after `from` seconds and prints `rate` lines a second, `lines` in all. */
const PRINT = { from: 0.6, rate: 3.2, lines: 9 };

/** An old computer with a receipt printer. When it works, the right total comes out. */
export function program(g: T.Group): void {
  const pc = new T.Group();
  pc.position.set(-1.15, 0, -0.1);
  g.add(pc);
  // The computer: base with vents and disk slot, then the monitor case round a dark frame.
  put(pc, box(3.4, 0.85, 2.6, 0.1), 'cream', 0, 0.45);
  times(9, (k) => put(pc, box(0.9, 0.035, 0.03, 0.01), 'black', -0.95, 0.22 + k * 0.055, 1.3));
  put(pc, box(1.2, 0.3, 0.05, 0.02), 'dark', 0.85, 0.55, 1.3);
  put(pc, box(0.95, 0.04, 0.06, 0.01), 'black', 0.85, 0.55, 1.32);
  glow(pc, box(0.09, 0.05, 0.03, 0.01), SCREEN_GREEN, 6).position.set(1.5, 0.25, 1.31);
  put(pc, box(3, 2.5, 1.1, 0.2), 'cream', 0, 2.2, 0.55);
  put(pc, box(2.4, 1.9, 1.2, 0.3), 'cream', 0, 2.15, -0.35);
  put(pc, sheet(rounded(2.62, 2.05, 0.2), 0.06), 'dark', 0, 2.27, 1.09);
  // The picture on the screen: four lines of code, the answer, and dark scan lines.
  const screen = (total: string): T.Texture | null =>
    drawn(512, 400, (c) => {
      c.fillStyle = '#021007';
      c.fillRect(0, 0, 512, 400);
      c.fillStyle = '#6dff9e';
      c.font = '600 34px "IBM Plex Mono", monospace';
      [
        'total = sum(prices)',
        'total -= coupon',
        'total *= 1 + tax',
        'print(round(total, 2))',
        '',
        `> ${total}`,
      ].forEach((words, k) => c.fillText(words, 28, 66 + k * 56));
      c.fillStyle = 'rgba(0,0,0,.28)';
      for (let y = 0; y < 400; y += 4) c.fillRect(0, y, 512, 1.6);
    });
  const [wrong, right] = [screen(WRONG), screen(RIGHT)];
  const lit = lamp(0xffffff, 0x04100a);
  lit.emissiveMap = wrong;
  lit.roughness = 0.12;
  // The glass bulges toward you, like an old tube.
  const face = new T.PlaneGeometry(2.4, 1.86, 24, 18);
  const at = face.getAttribute('position');
  for (let k = 0; k < at.count; k++)
    at.setZ(k, 0.16 * (1 - (at.getX(k) / 1.5) ** 2) * (1 - (at.getY(k) / 1.2) ** 2));
  face.computeVertexNormals();
  const tube = put(pc, face, lit, 0, 2.27, 1.1);
  whenAlive(tube, (time, on) => {
    lit.emissiveIntensity = 0.35 + 1.5 * on * (0.96 + 0.04 * Math.sin(time * 40));
    lit.emissiveMap = on > 0.5 ? right : wrong;
  });
  // Two dials under the screen.
  times(2, (k) =>
    knob(pc, 'dark', 0.09, 0.08, 16)
      .rotateX(HALF)
      .position.set(1.1 + k * 0.24, 1.08, 1.1),
  );

  // The keyboard: 48 keys in 4 rows, with darker keys at both ends.
  const keys = new T.Group();
  keys.position.set(-1.15, 0, 2.15);
  put(keys, box(3.4, 0.28, 1.15, 0.08), 'cream', 0, 0.16).rotation.x = 0.06;
  times(48, (k) => {
    const [col, row] = [k % 12, Math.floor(k / 12)];
    const key = put(
      keys,
      box(0.21, 0.13, 0.19, 0.035),
      col === 0 || col === 11 ? 'dark' : 'white',
      -1.38 + col * 0.25,
      0.35 - row * 0.014,
      -0.35 + row * 0.225,
    );
    key.rotation.x = 0.06;
  });
  g.add(keys);

  // The receipt printer.
  const till = new T.Group();
  till.position.set(2.15, 0, 0.5);
  till.rotation.y = -0.3;
  g.add(till);
  put(till, box(1.7, 1.15, 1.9, 0.16), 'dark', 0, 0.58);
  put(till, box(1.36, 0.07, 0.16, 0.02), 'black', 0, 1.15, 0.1);
  put(till, box(1.4, 0.02, 0.05, 0.005), 'chrome', 0, 1.18, 0.02);
  glow(till, ball(0.05), SCREEN_GREEN, 6).position.set(0.62, 0.9, 0.96);
  chip(till, -0.5, 1.15, -0.55, 0.3, 0.2);
  screw(till, 0.62, 1.16, -0.72);
  // The printed receipt. These numbers are pixels on its picture, from the top left.
  const words = drawn(320, 640, (c, w, h) => {
    c.fillStyle = '#fbfaf5';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#16211f';
    c.textAlign = 'center';
    c.font = `700 64px ${WORDS_FONT}`;
    c.fillText('RECEIPT', w / 2, 84);
    c.font = '500 30px "IBM Plex Mono", monospace';
    [
      ['Lamp', '14.50'],
      ['Tape', ' 8.27'],
      ['Coupon', '-2.50'],
      ['Tax', ' 1.68'],
    ].forEach(([a = '', b = ''], k) => {
      c.textAlign = 'left';
      c.fillText(a, 26, 160 + k * 52);
      c.textAlign = 'right';
      c.fillText(b, w - 26, 160 + k * 52);
    });
    c.fillRect(26, 356, w - 52, 4);
    c.textAlign = 'center';
    c.font = `700 92px ${WORDS_FONT}`;
    c.fillText(RIGHT, w / 2, 462);
  });
  const paper = new T.MeshStandardMaterial({
    name: 'paper',
    map: words,
    roughness: 0.9,
    side: T.DoubleSide,
  });
  // The length of the paper, in bench units.
  const long = 2.5;
  const strip = new T.PlaneGeometry(1.24, long, 1, 40);
  const flat = strip.getAttribute('position').clone();
  const slip = put(till, strip, paper, 0, 1.12, 0.1);
  whenAlive(slip, (time, on) => {
    // It comes out in short pushes, one for each line, and curls forward as it gets longer.
    const lines = Math.min(PRINT.lines, Math.max(0, time - PRINT.from) * PRINT.rate);
    const out = (on * (Math.floor(lines) + ramp(lines % 1, 0, 0.5))) / PRINT.lines;
    slip.visible = out > 0.01;
    const p = strip.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      const up = flat.getY(k) + long / 2 - long * (1 - out);
      const above = Math.max(0, up);
      p.setXYZ(k, flat.getX(k), up - above * above * 0.06, above * above * 0.17);
    }
    p.needsUpdate = true;
    strip.computeVertexNormals();
  });
}
