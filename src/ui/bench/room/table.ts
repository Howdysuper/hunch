/**
 * room/table.ts
 * What it does: builds the oak bench top and the green-blue repair mat on it.
 * Why it exists: the parts need something to lie on, and the mat lifts their colors off the wood.
 */
import * as T from 'three';
import { paint, matPrint, woodPrint } from '../paint';
import { box, put, rounded, sheet } from '../shapes';

const HALF = Math.PI / 2;

/** Wider than any screen can show, so the bench never ends in view. */
const WIDE = 90;
/** One copy of the wood picture covers this many units, so the grain is a believable size. */
const GRAIN = 15;

/** Thickness of the repair mat. */
export const MAT = 0.1;

/** The green-blue mat that the parts lie on. */
export function addMat(g: T.Object3D, wide: number, deep: number): void {
  const [w, d] = [wide / 2, deep / 2];
  const slab = new T.ExtrudeGeometry(rounded(wide, deep, 0.5), {
    depth: MAT - 0.04,
    bevelSize: 0.03,
    bevelThickness: 0.02,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // Stretch the printed grid once across the whole mat.
  const at = slab.getAttribute('position');
  const uv = slab.getAttribute('uv');
  for (let k = 0; k < at.count; k++) uv.setXY(k, (at.getX(k) + w) / wide, (at.getY(k) + d) / deep);
  const print = matPrint(wide, deep);
  const skin = new T.MeshPhysicalMaterial({
    map: print,
    roughness: 0.62,
    bumpMap: paint('dark').bumpMap,
    bumpScale: 0.5,
  });
  put(g, slab.rotateX(-HALF), skin, 0, -MAT + 0.02);
}

/** The bench top. Its front edge is close to you, and the wall is at the back. */
export function addBench(g: T.Object3D, back: number, front: number): void {
  const [wide, deep] = [WIDE, front - back];
  const wood = woodPrint();
  if (wood) wood.repeat.set(1 / GRAIN, 1 / GRAIN);
  const skin = new T.MeshPhysicalMaterial({
    map: wood,
    bumpMap: wood,
    bumpScale: 1.2,
    roughness: 0.46,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });
  // The top, and the darker front board under its edge.
  const top = sheet(rounded(wide, deep, 0.2), 1, 0.12).rotateX(-HALF);
  put(g, top, skin, 0, -MAT - 0.5, (front + back) / 2);
  put(g, box(wide - 2, 2.4, 0.6, 0.05), 'walnut', 0, -2.4, front - 1.2);
}
