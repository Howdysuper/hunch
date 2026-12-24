/**
 * machines/common.ts
 * What it does: holds what several machines share: a soft start-and-stop curve, and numbers made
 * of light.
 * Why it exists: so that each machine file only has its own pieces.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. The machine stands on y =
 * 0 with its middle at x = 0, z = 0, and is about 5 wide. whenAlive(shape, act) says what a shape
 * does once the machine works: `time` is the seconds since then, and `on` goes from 0 to 1.
 */
import * as T from 'three';
import { drawn, lamp, WORDS_FONT } from '../paint';
import { put, whenAlive } from '../shapes';

export const HALF = Math.PI / 2;

/** From 0 to 1, starting at `from` and taking `long` seconds, with a soft start and end. */
export const ramp = (time: number, from: number, long: number): number => {
  const x = Math.min(1, Math.max(0, (time - from) / long));
  return x * x * (3 - 2 * x);
};

/** The green of a small "power is on" light. */
export const SCREEN_GREEN = 0x58e39a;
/** How sharp the lit numbers are, in pixels across. */
const READOUT_PIXELS = 512;
/** Bright enough that lit numbers can be read in a dark room. */
const READOUT_GLOW = 2.6;

/** Numbers made of light, such as a clock. */
export function readout(g: T.Object3D, words: string, w: number, h: number, color: string): T.Mesh {
  const map = drawn(READOUT_PIXELS, Math.round((READOUT_PIXELS * h) / w), (c, pw, ph) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, pw, ph);
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${ph * 0.82}px ${WORDS_FONT}`;
    c.fillText(words, pw / 2, ph * 0.54, pw * 0.92);
  });
  const skin = lamp(0xffffff, 0x050607);
  skin.emissiveMap = map;
  const mesh = put(g, new T.PlaneGeometry(w, h), skin);
  whenAlive(mesh, (_, on) => (skin.emissiveIntensity = on * READOUT_GLOW));
  return mesh;
}
