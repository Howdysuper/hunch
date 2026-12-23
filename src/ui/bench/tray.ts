/**
 * tray.ts
 * What it does: a block of tool foam with a hole cut in the exact shape of one part.
 * Why it exists: mechanics keep tools in foam with a bright layer underneath, so a missing tool
 * is easy to see. Here, a bright hole means "this part is still in doubt".
 */
import * as T from 'three';
import { paint } from './paint';
import { put, rounded, sheet } from './shapes';

export const COLORS = {
  suspect: 0xf0512a,
  home: 0x3ea374,
  alive: 0x5fe0a2,
  aside: 0x8b9792,
  current: 0x7db8ff,
};

/** Width, depth and height of the foam. */
export const FOAM = { w: 2.1, d: 1.46, h: 0.3 };
const HALF = Math.PI / 2;

/**
 * How the hole is cut. The graphics chip keeps a hidden number for each pixel (the "stencil").
 * First we draw the part, squashed flat, and write the number `k` where it lands, with no color.
 * Then the black foam skips every pixel marked `k`, so you see the bright inside of the block.
 */
function cutter(k: number): T.MeshBasicMaterial {
  return new T.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: T.DoubleSide,
    stencilWrite: true,
    stencilRef: k,
    stencilFunc: T.AlwaysStencilFunc,
    stencilZPass: T.ReplaceStencilOp,
  });
}

export interface Tray {
  g: T.Group;
  /** The thin line around the edge. Its color repeats what the label says. */
  rim: T.MeshStandardMaterial;
}

/** `k` is a number from 1 to 255 that no other tray uses. */
export function makeTray(part: T.Group, k: number): Tray {
  const g = new T.Group();
  const block = (grow: number, tall: number): T.BufferGeometry =>
    sheet(rounded(FOAM.w + grow, FOAM.d + grow, 0.18), tall, 0.025).rotateX(-HALF);

  // Inside: a bright layer. We draw the back walls and the floor, as you would see them.
  const bright = new T.MeshStandardMaterial({
    color: COLORS.suspect,
    emissive: COLORS.suspect,
    emissiveIntensity: 0.28,
    roughness: 0.9,
    side: T.BackSide,
  });
  put(g, block(-0.08, FOAM.h - 0.04), bright, 0, FOAM.h / 2).castShadow = false;

  const foam = paint('rubber').clone();
  foam.color.set(0x24282b);
  foam.bumpScale = 1.1;
  Object.assign(foam, { stencilWrite: true, stencilRef: k, stencilFunc: T.NotEqualStencilFunc });
  const outside = put(g, block(0, FOAM.h), foam, 0, FOAM.h / 2);
  outside.castShadow = false;
  outside.renderOrder = -1;

  const hole = part.clone();
  const cut = cutter(k);
  hole.traverse((o) => {
    o.userData = {};
    if (o instanceof T.Mesh)
      Object.assign(o, { material: cut, castShadow: false, renderOrder: -2 });
  });
  hole.scale.set(1.06, 0.0005, 1.08);
  hole.position.y = FOAM.h + 0.002;
  g.add(hole);

  // The foam's own shadow. It is a frame, so that it does not make the inside dark.
  const frame = rounded(FOAM.w, FOAM.d, 0.18);
  frame.holes.push(rounded(FOAM.w - 0.3, FOAM.d - 0.3, 0.1));
  const hidden = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  put(g, sheet(frame, FOAM.h - 0.05, 0.01).rotateX(-HALF), hidden, 0, FOAM.h / 2).receiveShadow =
    false;

  const rim = new T.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.55 });
  const strip = rounded(FOAM.w - 0.09, FOAM.d - 0.09, 0.15);
  strip.holes.push(rounded(FOAM.w - 0.17, FOAM.d - 0.17, 0.12));
  put(g, sheet(strip, 0.014, 0.003).rotateX(-HALF), rim, 0, FOAM.h + 0.005).castShadow = false;
  return { g, rim };
}
