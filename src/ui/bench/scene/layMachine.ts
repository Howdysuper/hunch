/**
 * scene/layMachine.ts
 * What it does: puts one new machine on the empty bench, in order: the room, the parts, the
 * machine at the back, the tools and the probe.
 * Why it exists: every part has to land exactly under its label, so it is all measured from the
 * same plan and the same camera.
 */
import * as T from 'three';
import type { Layout } from '../../board/layout';
import { unitFor } from '../../board/pictures';
import { Probe } from '../cords';
import type { Rig, View } from '../rig';
import type { Daylight } from '../room';
import { fuse } from '../shapes';
import { ground, sizeAt } from './camera';
import { addFlashlight } from './flashlightParts';
import type { Moments } from './moments';
import { addParts } from './parts';
import { addClutter, addMachine, addRoom } from './surroundings';
import type { Anchor, At, Drawn, Frame, Stage } from './types';

interface Bare {
  m: Drawn;
  plan: Layout;
  frame: Frame;
  /** The camera must already be fitted to this frame. */
  rig: Rig;
  day: Daylight;
  moments: Moments;
  fixed: T.Group;
  world: T.Group;
  /** Lights whose shadows are drawn again when something moves. More may be added. */
  shades: T.LightShadow[];
}

export interface Laid {
  anchors: Anchor[];
  /** Where the camera looks after the repair. */
  reward: Partial<View>;
  /** The whole machine at the back, if this case has one. */
  hero: T.Object3D | null;
}

export function layMachine(bare: Bare): Laid {
  const { m, plan, frame, rig, day, moments, fixed, world, shades } = bare;
  const onMat = (px: number, py: number): T.Vector3 => ground(rig, frame, px, py);
  const at: At = (p) => onMat(p.x + frame.left, p.y + frame.top);
  const anchors = plan.spots.map((s) => {
    const point = at(s.stand);
    return { at: point, size: sizeAt(rig, point) };
  });

  const { back, front } = addRoom(fixed, frame, onMat, day);
  moments.begin();
  const stage: Stage = { plan, anchors, fixed, world, at, spring: moments.spring };
  const unit = unitFor(plan, m.flashlight);
  let reward: Partial<View>;
  let hero: T.Object3D | null = null;
  if (m.flashlight) {
    const torch = addFlashlight(stage, plan.between / unit, shades, day);
    [moments.items, reward, moments.onAlive] = [torch.items, torch.reward, torch.onAlive];
  } else {
    const { items, cords, lamps } = addParts(stage, m);
    [moments.items, moments.cords, moments.lamps] = [items, cords, lamps];
    const star = addMachine(stage, m, back, day);
    [hero, reward, moments.onAlive] = [star.hero, star.reward, star.onAlive];
  }
  addClutter(fixed, plan, frame.left, { unit, front, back: onMat(0, 0).z }, at);
  fuse(fixed);
  moments.probe = new Probe(world, moments.spring);
  // Where the probe's cable comes from: off the far right corner.
  moments.probe.anchor.set(onMat(frame.w, 0).x + 3, 0.05, back + 3);
  moments.listen(world);
  return { anchors, reward, hero };
}
