/**
 * scene/longPhoto.ts
 * What it does: takes one more picture for the long photo, with the light moved a little.
 * Why it exists: many small moves of the light and the camera, added up, give soft shadows and
 * smooth edges that no single frame can.
 */
import * as T from 'three';
import { EXPOSURES } from '../photo';
import type { Rig } from '../rig';
import type { Daylight } from '../room';
import { reshade, type Painter } from './painter';

/** This turn, in radians, spreads points out evenly over the lens. */
const GOLDEN_ANGLE = 2.39996;
/** How wide the lens is away from home, as a share of the distance. Wider blurs more. */
const LENS_SIZE = 0.0045;

interface Shot {
  painter: Painter;
  scene: T.Scene;
  rig: Rig;
  day: Daylight;
  shades: T.LightShadow[];
  /** How much glows, from 0 to 1. */
  shine: number;
  canvas: HTMLCanvasElement;
}

/** One picture for the long photo. Returns false when it is finished. */
export function develop({ painter, scene, rig, day, shades, shine, canvas }: Shot): boolean {
  const { photo, gl } = painter;
  const k = photo.count;
  const [w, h] = [canvas.width, canvas.height];
  const golden = k * GOLDEN_ANGLE;
  const { x, y, z, away } = rig.now;
  const middle = new T.Vector3(x, 0, z);
  day.scatter(k, EXPOSURES, middle);
  reshade(shades);
  const { camera } = rig;
  const place = camera.position.clone();
  // The camera's lens is a disc too. Away from home, that blurs what is near and far.
  const lens = rig.isHome ? 0 : Math.sqrt((k + 0.5) / EXPOSURES) * away * LENS_SIZE;
  camera.translateX(Math.cos(golden) * lens);
  camera.translateY(Math.sin(golden) * lens);
  camera.lookAt(x, y, z);
  // Shift by less than one pixel each time, to smooth the edges. These two steps never repeat.
  camera.setViewOffset(w, h, ((k * 0.7549) % 1) - 0.5, ((k * 0.5698) % 1) - 0.5, w, h);
  camera.updateMatrixWorld();
  photo.expose(scene, camera, shine);
  camera.clearViewOffset();
  camera.position.copy(place);
  camera.lookAt(x, y, z);
  camera.updateMatrixWorld();
  day.quick();
  reshade(shades);
  gl.setRenderTarget(null);
  canvas.dataset.exposed = String(photo.count);
  return photo.count < EXPOSURES;
}
