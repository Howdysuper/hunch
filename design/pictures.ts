/**
 * pictures.ts
 * What it does: photographs every part, every foam tray and every whole machine on a clear
 * background.
 * Why it exists: scripts/make-pictures.mjs opens this page and saves what it draws. It is a
 * tool for us, and is not part of the app.
 */
import * as T from 'three';
import { LOOKS } from '../src/builder/lookFor';
import { makePieces } from '../src/ui/bench/flashlight';
import { makePart } from '../src/ui/bench/kit';
import { MACHINES, makeMachine } from '../src/ui/bench/machines';
import { roomToReflect } from '../src/ui/bench/paint';
import type { Act } from '../src/ui/bench/shapes';
import { FOAM, makeTray } from '../src/ui/bench/tray';
import { PICTURE } from '../src/ui/board/pictures';
import '../src/ui/tokens.css';

// Labels are drawn with this font, so wait for it.
await document.fonts.load('700 20px "Barlow Condensed"');

const UNIT = 150; // pixels for one unit of a part
/** Draw larger, then shrink: that makes edges smooth. */
const EXTRA = 2;
const canvas = document.querySelector('canvas') ?? document.createElement('canvas');
const gl = new T.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  stencil: true,
  preserveDrawingBuffer: true,
});
gl.toneMapping = T.ACESFilmicToneMapping;
gl.toneMappingExposure = 1.12;
gl.shadowMap.enabled = true;
/** Nothing below the table can be seen. */
const TABLE = new T.Plane(new T.Vector3(0, 1, 0), 0);
const scene = new T.Scene();
scene.environment = new T.PMREMGenerator(gl).fromScene(roomToReflect(), 0.015).texture;
scene.environmentIntensity = 0.62;
const sun = new T.DirectionalLight(0xffecd2, 3.4);
sun.position.set(-9, 16, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 9;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 50 });
const ground = new T.Mesh(
  new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
  new T.ShadowMaterial({ opacity: 0.42 }),
);
ground.receiveShadow = true;
scene.add(sun, new T.HemisphereLight(0xdbe8ff, 0x9a6a42, 1.3), ground);

interface Shot {
  /** Size in units. */
  w: number;
  h: number;
  /** Pixels for one unit. */
  unit: number;
  /** Where the camera stands: around, and up. In degrees. */
  turn: number;
  tilt: number;
  /** How far above the bottom the ground is, as a share of the height. */
  low: number;
  shadow: boolean;
}

function photo(what: T.Object3D, { w, h, unit, turn, tilt, low, shadow }: Shot): string {
  const camera = new T.OrthographicCamera(-w / 2, w / 2, h * (1 - low), -h * low, 1, 90);
  const [a, b] = [T.MathUtils.degToRad(turn), T.MathUtils.degToRad(tilt)];
  camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
  camera.position.multiplyScalar(40);
  camera.lookAt(0, 0, 0);
  ground.visible = shadow;
  gl.clippingPlanes = shadow ? [TABLE] : [];
  gl.setSize(w * unit * EXTRA, h * unit * EXTRA);
  what.traverse((o) => {
    const { act } = o.userData as { act?: Act };
    act?.(0, 0); // everything is still switched off
    // On the bench, glass only adds light. On a clear background there is nothing to add it to.
    if (
      o instanceof T.Mesh &&
      o.material instanceof T.MeshPhysicalMaterial &&
      o.material.transparent
    )
      Object.assign(o.material, {
        color: new T.Color(0x9fc0c8),
        opacity: 0.2,
        blending: T.NormalBlending,
      });
  });
  scene.add(what);
  gl.render(scene, camera);
  scene.remove(what);
  const small = document.createElement('canvas');
  [small.width, small.height] = [Math.round(w * unit), Math.round(h * unit)];
  const pen = small.getContext('2d');
  if (pen) {
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(canvas, 0, 0, small.width, small.height);
  }
  return small.toDataURL('image/webp', 0.88);
}

const PART: Shot = { ...PICTURE.part, unit: UNIT, turn: 0, tilt: 43, low: 0.32, shadow: false };
const out: Record<string, string> = {};
for (const look of LOOKS) {
  out[look] = photo(makePart(look), PART);
  const { g, rim } = makeTray(makePart(look), 1);
  rim.color.set(0x8b9792);
  g.position.y = -FOAM.h; // so that a part at y = 0 sits in the hole
  out[`${look}-tray`] = photo(g, PART);
}
['flashlight-back', 'flashlight-body', 'flashlight-head'].forEach((name, k) => {
  const g = new T.Group();
  g.position.y = 1;
  for (const p of makePieces().filter((x) => x.part === k)) {
    p.g.position.x = p.out;
    g.add(p.g);
  }
  out[name] = photo(g, { ...PART, ...PICTURE.piece });
});

/** Covers for the case list. */
const COVER: Shot = { w: 8, h: 6, unit: 90, turn: -28, tilt: 18, low: 0.21, shadow: true };
for (const [id, { tall }] of Object.entries(MACHINES)) {
  const whole = makeMachine(id);
  const h = tall * (id === 'laptop' || id === 'program' ? 1.16 : 1.02);
  if (whole) out[`case-${id}`] = photo(whole, { ...COVER, h, w: (h * 4) / 3, unit: 540 / h });
}
const torch = new T.Group();
torch.position.y = 0.86;
torch.rotation.y = 0.35;
for (const p of makePieces()) {
  p.g.position.x = p.home;
  torch.add(p.g);
}
out['case-flashlight'] = photo(new T.Group().add(torch), {
  ...COVER,
  w: 5.6,
  h: 4.2,
  unit: 540 / 4.2,
  low: 0.34,
  tilt: 28,
});
Object.assign(window, { pictures: out });
