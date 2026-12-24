/**
 * scene/camera.ts
 * What it does: the sums between the flat page and the 3D bench. Where a pixel lands on the mat,
 * which part is under your finger, and where each label should go.
 * Why it exists: labels are normal parts of the page, so the 3D parts have to line up with them.
 */
import * as T from 'three';
import type { Layout } from '../../board/layout';
import { LENS, type Rig, type View } from '../rig';
import type { Anchor, Follow, Frame } from './types';

/** A line from the camera through a point of the picture. */
function rayAt(rig: Rig, { w, h }: Frame, px: number, py: number): T.Raycaster {
  const ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2((px / w) * 2 - 1, 1 - (py / h) * 2), rig.camera);
  return ray;
}

/** Where a point on the picture lands on the mat: aim a ray from the camera through it. */
export function ground(rig: Rig, frame: Frame, px: number, py: number): T.Vector3 {
  const hit = new T.Vector3();
  rayAt(rig, frame, px, py).ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0)), hit);
  return hit;
}

/** Far things look smaller. Make them that much larger, so every part gets the same space. */
export function sizeAt({ camera, home }: Rig, point: T.Vector3): number {
  return -point.clone().applyMatrix4(camera.matrixWorldInverse).z / home.away;
}

/** About the middle of a part, above the mat, and how close a finger has to come. In units. */
const MIDDLE = 0.75;
const REACH = 0.95;

/** The part under a point of the picture, if there is one. */
export function partAt(
  rig: Rig,
  frame: Frame,
  anchors: Anchor[],
  px: number,
  py: number,
): number | null {
  const ray = rayAt(rig, frame, px, py);
  let best: { i: number; far: number } | null = null;
  anchors.forEach(({ at, size }, i) => {
    const middle = at.clone().setY(MIDDLE * size);
    const far = ray.ray.distanceToPoint(middle);
    if (far < REACH * size && (!best || far < best.far)) best = { i, far };
  });
  return (best as { i: number } | null)?.i ?? null;
}

/** The view must be at least this many units wide, so a narrow phone still sees the machine. */
const WIDE_ENOUGH = 8.4;

/** `away` in a reward is how many units tall the view is. Turn that into a distance. */
export function framed({ w, h }: Frame, view: Partial<View>): Partial<View> {
  const tall = Math.max(view.away ?? 6, WIDE_ENOUGH / (w / h));
  const y = (view.y ?? 0) - tall * 0.05; // a little higher, so that the buttons do not cover it
  return { ...view, y, away: tall / 2 / Math.tan(T.MathUtils.degToRad(LENS / 2)) };
}

/** How close to home counts as exactly home. Smaller than anyone can see. */
const EXACT = 0.004;
/** Labels never shrink below this share of their normal size. */
const SMALLEST = 0.2;

/** Is the camera at home, and not merely on its way there? */
export function isExactlyHome(rig: Rig): boolean {
  const { tilt, turn, x, z } = rig.now;
  return (
    rig.isHome &&
    Math.abs(tilt - rig.home.tilt) + Math.abs(Math.sin(turn / 2)) + Math.abs(x) + Math.abs(z) <
      EXACT
  );
}

/** Where each label should be now, as a move from where it sits at home. */
export function labelMoves(
  { camera, home }: Rig,
  { w, h, left, top }: Frame,
  spots: Layout['spots'],
  anchors: Anchor[],
): Follow {
  return spots.map((s) => {
    const { at, size } = anchors[s.i] ?? { at: new T.Vector3(), size: 1 };
    const p = at.clone().project(camera);
    const far = -at.clone().applyMatrix4(camera.matrixWorldInverse).z;
    return {
      x: ((p.x + 1) / 2) * w - left - s.stand.x,
      y: ((1 - p.y) / 2) * h - top - s.stand.y,
      size: Math.max(SMALLEST, (home.away * size) / far),
    };
  });
}
