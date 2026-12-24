/**
 * scene/flashlightParts.ts
 * What it does: puts the flashlight on the bench, slides its pieces apart along one line, and
 * switches it on when it is fixed.
 * Why it exists: a flashlight is one object that comes apart, and not five parts in five trays.
 */
import * as T from 'three';
import { makeBeam, makePieces } from '../flashlight';
import type { View } from '../rig';
import type { Daylight } from '../room';
import { fading, ownPaint, type Item } from './items';
import { HOVER_SECONDS, TIMING } from './timing';
import type { Stage } from './types';

/** How high the flashlight lies above the mat, and how much higher it is picked up. In units. */
const RESTS = 0.95;
const RAISED = 1.1;
/** Brightness of the two lamps inside it when it is on. */
const BEAM = 60;
const GLOW = 14;
/** How much the room darkens, from 0 to 1, so that the beam shows. */
const NIGHT = 0.86;

/** All five pieces slide along one line. `apart` is the space between two parts, in units. */
export function addFlashlight(
  stage: Stage,
  apart: number,
  shades: T.LightShadow[],
  day: Daylight,
): { items: Item[]; reward: Partial<View>; onAlive: (on: number) => void } {
  const { spots } = stage.plan;
  const { at: middle, size } = stage.anchors[1] ?? { at: new T.Vector3(), size: 1 };
  const body = new T.Group();
  body.position.set(middle.x, RESTS * size, middle.z);
  body.scale.setScalar(size);
  body.rotation.order = 'YXZ';
  stage.world.add(body);
  const pieces = makePieces();
  const { mesh, set } = makeBeam();
  // The flashlight points along x. These are places along it, from its middle.
  mesh.position.x = 2.1; // where the visible beam starts
  const spot = new T.SpotLight(0xffdca6, 0, 0, 0.29, 0.55, 0.35);
  spot.position.x = 1.7; // the bulb
  spot.target.position.set(12, 0, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.camera.near = 1.2;
  spot.shadow.bias = -0.002;
  shades.push(spot.shadow);
  const inside = new T.PointLight(0xffd9a0, 0, 5, 1.5);
  inside.position.x = 1.95; // the light caught in the reflector
  body.add(mesh, spot, spot.target, inside, ...pieces.map((p) => p.g));

  const items = spots.map((s): Item => {
    const mine = pieces.filter((p) => p.part === s.i);
    const skins = ownPaint(mine.map((p) => p.g));
    const now = { lift: 1, hover: 0, swap: 0 };
    const pose = (): void => {
      const hop = Math.sin((now.swap % 1) * Math.PI);
      for (const p of mine) {
        const x = p.home + now.lift * ((s.i - 1) * (apart / size) + p.out - p.home);
        // A swapped piece hops up 3 units and back 1.5, and rolls over once.
        p.g.position.set(x, now.lift * p.up + hop * 3 + now.hover * 0.14, -hop * 1.5);
        p.g.rotation.x = now.hover * 0.35 + (now.swap % 1) * 2 * Math.PI;
      }
    };
    return {
      depth: s.depth,
      state: 'suspect',
      // Longer than a single part, because the pieces travel further.
      lift: stage.spring(1, TIMING.settle * 1.4, (v) => ((now.lift = v), pose())),
      swap: stage.spring(0, TIMING.swap, (v) => ((now.swap = v), pose())),
      hover: stage.spring(0, HOVER_SECONDS, (v) => ((now.hover = v), pose())),
      fade: fading(stage.spring, skins),
      tint: () => undefined,
    };
  });
  // The view after the repair: close, low, and turned to see the beam hit the wall.
  const reward = { x: middle.x + 0.6, y: 3.1, z: middle.z - 6, turn: 0.62, tilt: 0.17, away: 11 };
  const onAlive = (a: number): void => {
    // Pick it up, turn it toward the wall, and switch it on.
    const lit = Math.max(0, a * 1.6 - 0.6);
    body.rotation.set(0, a * (Math.PI / 2 + 0.1), a * 0.17);
    body.position.y = RESTS * size + a * RAISED;
    set(lit);
    spot.intensity = lit * BEAM;
    inside.intensity = lit * GLOW;
    day.dim(1 - a * NIGHT);
  };
  return { items, reward, onAlive };
}
