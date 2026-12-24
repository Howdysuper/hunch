/**
 * scene/surroundings.ts
 * What it does: fits the workshop around the diagram: the room, the whole machine at the back,
 * and tools in the empty places.
 * Why it exists: diagrams have many sizes, so the room is measured from each one.
 */
import * as T from 'three';
import type { Layout } from '../../board/layout';
import { MACHINES, makeMachine } from '../machines';
import type { View } from '../rig';
import { addBench, addMat, addWall, clutter, MAT, type Daylight } from '../room';
import type { At, Drawn, Frame, Stage } from './types';

/** All in bench units. How far behind the diagram the machine and the wall stand. */
const MACHINE_BACK = 6;
const WALL_BEHIND = 5;
/** How far the bench top comes toward you, past the diagram. */
const FRONT_EDGE = 7;

/** `ground` says where a pixel of the picture lands on the mat. */
export function addRoom(
  fixed: T.Group,
  { w, h }: Frame,
  ground: (px: number, py: number) => T.Vector3,
  day: Daylight,
): { back: number; front: number } {
  const [near, far] = [ground(w, h), ground(w, 0)];
  const edge = Math.min(0.7, far.x * 0.05); // a strip of bare wood around the mat
  const deep = near.z - far.z - 2 * edge;
  const mat = new T.Group();
  addMat(mat, Math.max(4, near.x * 2 - 2 * edge), deep);
  mat.position.z = (near.z + far.z) / 2;
  fixed.add(mat);
  const back = far.z - MACHINE_BACK;
  addBench(fixed, back - WALL_BEHIND, near.z + FRONT_EDGE);
  addWall(fixed, back - WALL_BEHIND);
  day.aim(Math.max(far.x, near.z - far.z) * 0.78 + 5); // light a bit more than the mat
  return { back, front: near.z };
}

/** The whole machine stands at the back. Without one, the part that was dead is the star. */
export function addMachine(
  stage: Stage,
  m: Drawn,
  back: number,
  day: Daylight,
): { hero: T.Object3D | null; reward: Partial<View>; onAlive: (on: number) => void } {
  const recipe = MACHINES[m.id];
  const whole = makeMachine(m.id);
  if (!recipe || !whole) {
    const { at, size } = stage.anchors[m.dead] ?? { at: new T.Vector3(), size: 1 };
    return {
      hero: null,
      reward: { x: at.x, y: 0.7 * size, z: at.z, turn: -0.45, tilt: 0.4, away: 4.6 },
      onAlive: (a) => day.dim(1 - a * 0.3),
    };
  }
  whole.position.set(0, -MAT, back);
  stage.world.add(whole);
  return {
    hero: whole,
    reward: { x: 0, y: recipe.high, z: back, turn: -0.4, tilt: 0.2, away: recipe.tall },
    onAlive: (a) => day.dim(1 - a * recipe.dark),
  };
}

/** Space beside the diagram, in units, that is wide enough for a tool. */
const BESIDE = 2.4;

/** Tools go in cells that no part uses, and beside the diagram if there is room. */
export function addClutter(
  fixed: T.Group,
  plan: Layout,
  left: number,
  /** Pixels for one unit, and the z of the diagram's front and back edges. */
  { unit, front, back }: { unit: number; front: number; back: number },
  at: At,
): void {
  const { spots, box, between, rows, height, width } = plan;
  const places: { x: number; z: number; wide: number }[] = [];
  const lefts = [...new Set(spots.map((s) => s.x))];
  const tops = [...new Set(spots.map((s) => s.y))];
  for (const y of tops)
    for (const x of lefts)
      if (!spots.some((s) => s.x === x && s.y === y)) {
        const p = at({ x: x + box.w / 2, y: y + (height / rows) * 0.52 });
        places.push({ x: p.x, z: p.z, wide: Math.min(box.w, height / rows) / unit });
      }
  const side = Math.min(...lefts);
  const room = (side + left) / unit;
  if (room > BESIDE && width > 0)
    for (const x of [side - (side + left) / 2, width - side + (side + left) / 2]) {
      const p = at({ x, y: height * 0.62 });
      places.push({ x: p.x, z: p.z, wide: Math.min(room, between / unit) });
    }
  // Fixed places behind and in front of the diagram, in units: x, z and width.
  places.push(
    { x: -5.6, z: back - 2.6, wide: 3 },
    { x: 5.4, z: back - 2.2, wide: 3 },
    { x: 7.6, z: back - 4, wide: 2 },
  );
  places.push({ x: 4.5, z: front + 3, wide: 2 }, { x: -6, z: front + 3.4, wide: 2 });
  clutter(fixed, places);
}
