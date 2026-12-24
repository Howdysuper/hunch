/**
 * scene/parts.ts
 * What it does: puts each part in its foam, lays the wires between them, and says how a part
 * floats, turns and gets swapped.
 * Why it exists: this is the machine you are fixing, built from the same plan as the flat board.
 */
import * as T from 'three';
import type { Look } from '../../../builder/lookFor';
import { Cord, testPoint } from '../cords';
import { makePart } from '../kit';
import { FOAM, makeTray } from '../tray';
import { fading, ownPaint, tinting, type Item } from './items';
import { HOVER_SECONDS, TIMING } from './timing';
import type { Drawn, Stage } from './types';

/** A ring on the mat where a check can be made. Its color later shows what the check said. */
export interface TestRing {
  ring: T.MeshStandardMaterial;
  check: number;
}

/** How high a suspect floats, and how much higher when you point at it. In units. */
const FLOAT = 0.98;
const POINTED = 0.16;
/** How high and how far back a swapped part flies, so it is clear that a new one came. */
const HOP = { up: 3.6, back: 1.6 };

/** `number` is what the tray uses to cut its own hole, so no two parts may share one. */
function addPart(
  stage: Stage,
  look: Look,
  at: T.Vector3,
  size: number,
  i: number,
  depth: number,
): Item {
  const part = makePart(look);
  const tray = makeTray(part, i + 1);
  const holder = new T.Group().add(part);
  for (const g of [tray.g, holder]) {
    g.position.copy(at);
    g.scale.setScalar(size);
  }
  stage.fixed.add(tray.g);
  stage.world.add(holder);
  const skins = ownPaint([part]);

  const now = { lift: 1, swap: 0, hover: 0 };
  const pose = (): void => {
    const { lift, swap, hover } = now;
    const out = swap % 1; // 0 is on the bench, and 0.5 is up and away
    const hop = Math.sin(out * Math.PI);
    part.position.set(
      0,
      0.05 + lift * FLOAT + hover * POINTED + hop * HOP.up,
      -lift * 0.12 - hop * HOP.back,
    );
    const loose = 0.12 + lift * 0.5; // a part that sits in its foam cannot turn much
    // Angles in radians: a small tip, a turn to show itself, and one full spin during a swap.
    part.rotation.set(hover * 0.12, lift * 0.24 + hover * loose + out * 2 * Math.PI, lift * 0.1);
    for (const { m } of skins) m.envMapIntensity = 1 + hop * 0.6;
  };
  return {
    depth,
    state: 'suspect',
    lift: stage.spring(1, TIMING.settle, (v) => ((now.lift = v), pose())),
    swap: stage.spring(0, TIMING.swap, (v) => ((now.swap = v), pose())),
    hover: stage.spring(0, HOVER_SECONDS, (v) => ((now.hover = v), pose())),
    fade: fading(stage.spring, skins),
    tint: tinting(stage.spring, tray.rim),
  };
}

/** Move the end of a wire to the edge of its foam. */
function trim(
  stage: Stage,
  end: T.Vector3 | undefined,
  next: T.Vector3 | undefined,
  part: number,
): void {
  const size = stage.anchors[part]?.size ?? 1;
  if (end && next)
    end.add(
      next
        .clone()
        .sub(end)
        .setLength((FOAM.w / 2) * size + 0.02),
    );
}

export function addParts(
  stage: Stage,
  m: Drawn,
): { items: Item[]; cords: Cord[]; lamps: TestRing[] } {
  const { spots, wires } = stage.plan;
  const items = spots.map((s) => {
    const { at: point, size } = stage.anchors[s.i] ?? { at: stage.at(s.stand), size: 1 };
    return addPart(stage, m.looks[s.i] ?? 'box', point, size, s.i, s.depth);
  });
  const cords = wires.map((wire) => {
    const corners = wire.at.map((p) => stage.at(p).setY(0.08));
    trim(stage, corners[0], corners[1], wire.from);
    trim(stage, corners.at(-1), corners.at(-2), wire.to);
    return new Cord(stage.fixed, wire.from, corners);
  });
  const lamps: TestRing[] = [];
  m.checksAt.forEach((i, check) => {
    const s = spots[i];
    if (s && s.probe !== s.stand)
      lamps.push({ ring: testPoint(stage.fixed, stage.at(s.probe).setY(0.02)), check });
  });
  return { items, cords, lamps };
}
