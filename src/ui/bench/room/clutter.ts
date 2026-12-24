/**
 * room/clutter.ts
 * What it does: puts tools in the empty places around the parts.
 * Why it exists: things look real when they sit somewhere. The tools only ever fill empty space,
 * and none of them is a clue.
 */
import * as T from 'three';
import { fuse } from '../shapes';
import { screwdriver, wrench, pliers } from './handTools';
import { meter, dish, mug, tape } from './deskThings';

const HALF = Math.PI / 2;

/** Lay a standing tool down on the bench. */
function flat(make: (g: T.Object3D) => void, high: number): (g: T.Object3D) => void {
  return (g) => {
    const t = new T.Group();
    make(t);
    t.rotation.x = -HALF;
    t.position.y = high;
    g.add(t);
  };
}

/** Things that can lie in an empty spot, and about how wide each one is. */
const CLUTTER: { make: (g: T.Object3D) => void; turn: number; wide: number }[] = [
  // turn: radians, so nothing lies perfectly straight. wide: in bench units.
  { make: meter, turn: 0.32, wide: 3 },
  { make: flat((g) => screwdriver(g, 'yellow'), 0.2), turn: 0.7, wide: 2 },
  { make: dish, turn: 0, wide: 1.8 },
  { make: mug, turn: -0.5, wide: 1.6 },
  { make: flat(wrench, 0.07), turn: -0.9, wide: 2 },
  { make: (g) => tape(g, 'teal'), turn: 0, wide: 1.3 },
  { make: flat(pliers, 0.1), turn: 0.4, wide: 1.8 },
];

/** Put tools in the empty places. Bigger places come first in the list. */
export function clutter(g: T.Object3D, places: { x: number; z: number; wide: number }[]): void {
  const left = [...CLUTTER];
  for (const p of places) {
    const k = left.findIndex((c) => c.wide <= p.wide);
    const [thing] = k < 0 ? [] : left.splice(k, 1);
    if (!thing) continue;
    const t = new T.Group();
    thing.make(t);
    fuse(t);
    t.position.set(p.x, 0, p.z);
    t.rotation.y = thing.turn;
    g.add(t);
  }
}
