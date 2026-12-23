/**
 * pictures.ts
 * What it does: finds the still picture for a part, and says how large to draw it.
 * Why it exists: the pictures are photos of the 3D kit (see scripts/make-pictures.mjs), so the
 * flat board and the bench always show the same thing.
 */
import type { Machine } from '../../builder/buildCase';
import type { Layout } from './layout';

/** The flashlight is the one machine with its own hand-made pieces. */
export const isFlashlight = (c: Machine): boolean =>
  c.parts.map((p) => p.name).join() === 'Batteries,Switch,Bulb' &&
  c.looks.join() === 'battery,switch,bulb';

/** Where the three photos meet when the flashlight is whole, from the middle of the body. */
export const JOINED = [-0.35, 0, 1.1];

const PIECES = ['flashlight-back', 'flashlight-body', 'flashlight-head'];

export const pictureOf = (c: Machine, i: number): string =>
  `/pictures/${isFlashlight(c) ? PIECES[i] : c.looks[i]}.webp`;

/** The foam under a part, with a hole in its shape. */
export const trayOf = (c: Machine, i: number): string => `/pictures/${c.looks[i]}-tray.webp`;

/** The width and height of a picture, measured in the bench's own units. */
export const PICTURE = { part: { w: 2.9, h: 2.15 }, piece: { w: 4.1, h: 2.3 } };

/** Pixels for one unit. A part is about 1.5 units wide. */
export function unitFor(plan: Layout, flashlight: boolean): number {
  if (!flashlight) return Math.min(plan.box.art / PICTURE.part.h, plan.box.w / 2.3);
  return Math.min(plan.box.art / PICTURE.piece.h, plan.between / 3.75);
}
