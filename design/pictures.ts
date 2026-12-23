/**
 * pictures.ts
 * What it does: photographs every part in the 3D kit on a clear background.
 * Why it exists: scripts/make-pictures.mjs opens this page and saves what it draws. It is a
 * tool for us, and is not part of the app.
 */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LOOKS } from '../src/builder/lookFor';
import { makePieces } from '../src/ui/bench/flashlight';
import { makePart } from '../src/ui/bench/kit';
import { PICTURE } from '../src/ui/board/pictures';

const UNIT = 110; // pixels for one unit
const TILT = T.MathUtils.degToRad(43);
const canvas = document.querySelector('canvas') ?? document.createElement('canvas');
const gl = new T.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
gl.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene();
scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 1.1;
const sun = new T.DirectionalLight(0xfff4e2, 2.6);
sun.position.set(-5, 16, 6);
scene.add(sun);

function photo(what: T.Object3D, size: { w: number; h: number }): string {
  const camera = new T.OrthographicCamera(
    -size.w / 2,
    size.w / 2,
    size.h * 0.68,
    -size.h * 0.32,
    1,
    60,
  );
  camera.position.set(0, Math.sin(TILT) * 30, Math.cos(TILT) * 30);
  camera.lookAt(0, 0, 0);
  gl.setSize(size.w * UNIT, size.h * UNIT);
  what.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      o.material instanceof T.MeshStandardMaterial &&
      o.material.transparent
    )
      Object.assign(o.material, { color: new T.Color(0x8fa9b5), opacity: 0.42 }); // glass on white paper
  });
  scene.add(what);
  gl.render(scene, camera);
  scene.remove(what);
  return canvas.toDataURL('image/webp', 0.86);
}

const out: Record<string, string> = {};
for (const look of LOOKS) {
  const part = makePart(look);
  part.traverse((o) => (o.visible = o.userData.draw !== true)); // no steam yet
  out[look] = photo(part, PICTURE.part);
}
['flashlight-back', 'flashlight-body', 'flashlight-head'].forEach((name, k) => {
  const g = new T.Group();
  g.position.y = 1;
  for (const p of makePieces().filter((x) => x.part === k)) {
    p.g.position.x = p.out;
    g.add(p.g);
  }
  out[name] = photo(g, PICTURE.piece);
});
Object.assign(window, { pictures: out });
