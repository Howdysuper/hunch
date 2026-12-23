/**
 * stage.ts
 * What it does: two other ways to show doubt: an instruction sheet, and parts hung on threads.
 * Why it exists: the team should choose between real designs. The app itself does not use this
 * file. The third design, the shadow board, is the bench in src/ui/bench.
 */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Moment } from '../src/game/round';
import type { Layout } from '../src/ui/board/layout';
import type { Drawn } from '../src/ui/bench/scene';
import { makePart } from '../src/ui/bench/kit';
import { Spring } from '../src/ui/bench/spring';

export type Idea = 'sheet' | 'threads';

const INK = 0x16211f;
const DOUBT = 0xc8431f;

const LOOK = {
  // Seen from a corner and drawn flat, the way assembly instructions are.
  sheet: { tilt: 36, turn: 0.62, lift: 1.25 },
  // Seen from lower down, so that you look up along the threads.
  threads: { tilt: 27, turn: 0, lift: 1.05 },
};

export class Stage {
  private readonly gl: T.WebGLRenderer;
  private readonly scene = new T.Scene();
  private readonly camera = new T.OrthographicCamera();
  private readonly springs: Spring[] = [];
  private readonly parts: { lift: Spring; depth: number }[] = [];
  private size = { w: 1, h: 1, unit: 1 };
  private frame = 0;
  private last = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly idea: Idea,
  ) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2));
    if (idea === 'sheet') return;
    this.gl.toneMapping = T.ACESFilmicToneMapping;
    this.gl.shadowMap.enabled = true;
    this.scene.environment = new T.PMREMGenerator(this.gl).fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    this.scene.environmentIntensity = 0.22;
  }

  build(m: Drawn, plan: Layout, inset: number): void {
    const [w, h] = [plan.width + 2 * inset, plan.height + 2 * inset];
    this.size = { w, h, unit: plan.box.art / (this.idea === 'sheet' ? 2.5 : 2.3) };
    const { unit } = this.size;
    this.gl.setSize(w, h, false);
    const tilt = T.MathUtils.degToRad(LOOK[this.idea].tilt);
    Object.assign(this.camera, { left: -w / unit / 2, right: w / unit / 2, near: 1, far: 200 });
    Object.assign(this.camera, { top: h / unit / 2, bottom: -h / unit / 2 });
    this.camera.position.set(0, Math.sin(tilt) * 80, Math.cos(tilt) * 80);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();

    const at = (p: { x: number; y: number }): T.Vector3 => this.ground(p.x + inset, p.y + inset);
    if (this.idea === 'threads') this.addTable();
    for (const wire of plan.wires) this.addWire(wire.at.map(at));
    for (const s of plan.spots) {
      const place = new T.Group();
      place.position.copy(at(s.stand));
      this.scene.add(place);
      const part = makePart(m.looks[s.i] ?? 'box');
      const lift = this.idea === 'sheet' ? this.drawn(place, part) : this.hung(place, part);
      this.parts.push({ lift, depth: s.depth });
    }
  }

  know(now: Moment, first: boolean): void {
    this.parts.forEach((p, i) => {
      const wait = first ? 0 : 0.2 + Math.abs(p.depth - 3) * 0.09;
      p.lift.go(now.parts[i] === 'suspect' ? 1 : 0, wait);
      if (first) p.lift.jump();
    });
    this.last = performance.now();
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    let busy = false;
    for (const s of this.springs) for (let k = 0; k < 3; k++) if (s.step(dt / 3)) busy = true;
    this.gl.render(this.scene, this.camera);
    this.frame = busy ? requestAnimationFrame(this.tick) : 0;
  };

  private spring(apply: (v: number) => void): Spring {
    const s = new Spring(1, 0.7, apply);
    this.springs.push(s);
    return s;
  }

  private ground(px: number, py: number): T.Vector3 {
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2((px / this.size.w) * 2 - 1, 1 - (py / this.size.h) * 2),
      this.camera,
    );
    const hit = new T.Vector3();
    ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0)), hit);
    return hit;
  }

  /** Instruction sheet: white shapes with ink edges, and dashed lines down to the outline. */
  private drawn(place: T.Group, part: T.Group): Spring {
    const inks: (T.LineBasicMaterial | T.MeshBasicMaterial)[] = [];
    const fills: T.MeshBasicMaterial[] = [];
    const meshes: T.Mesh[] = [];
    part.traverse((o) => o instanceof T.Mesh && meshes.push(o));
    for (const mesh of meshes) {
      if (mesh.userData.draw) {
        mesh.visible = false;
        continue;
      }
      const fill = new T.MeshBasicMaterial({
        color: 0xffffff,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
      mesh.material = fill;
      fills.push(fill);
      const ink = new T.LineBasicMaterial({ color: INK });
      inks.push(ink);
      mesh.add(new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 40), ink));
      // The outline: the same shape, a little fatter, seen only from behind.
      const back = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
      inks.push(back);
      mesh.add(new T.Mesh(fatter(mesh.geometry, 0.022), back));
    }
    part.rotation.y = LOOK.sheet.turn;
    const outline = new T.Group();
    const box = new T.Box3().setFromObject(part);
    const [x, z] = [(box.max.x - box.min.x) / 2 + 0.1, (box.max.z - box.min.z) / 2 + 0.1];
    const corners = [
      [-x, -z],
      [x, -z],
      [x, z],
      [-x, z],
    ].map(([a = 0, b = 0]) => new T.Vector3(a, 0.01, b));
    outline.add(
      new T.LineLoop(
        new T.BufferGeometry().setFromPoints(corners),
        new T.LineBasicMaterial({ color: DOUBT }),
      ),
    );
    const dash = new T.LineDashedMaterial({ color: DOUBT, dashSize: 0.09, gapSize: 0.07 });
    const guides = corners.map((c) => {
      const line = new T.Line(new T.BufferGeometry().setFromPoints([c, c.clone().setY(1)]), dash);
      line.computeLineDistances();
      outline.add(line);
      return line;
    });
    place.add(part, outline);
    const [ink, faint] = [new T.Color(INK), new T.Color(0x8e9a95)];
    const [white, wash] = [new T.Color(0xffffff), new T.Color(0xf7d3c5)];
    return this.spring((v) => {
      part.position.y = v * LOOK.sheet.lift;
      outline.visible = v > 0.02;
      guides.forEach((g) => (g.scale.y = Math.max(0.01, v * LOOK.sheet.lift)));
      inks.forEach((m) => m.color.copy(faint).lerp(ink, v));
      fills.forEach((m) => m.color.copy(white).lerp(wash, v));
    });
  }

  /** In suspense: a thread runs from the part up into the dark. Evidence lets it down. */
  private hung(place: T.Group, part: T.Group): Spring {
    const top = new T.Box3().setFromObject(part).max.y;
    part.traverse((o) => {
      if (o.userData.draw) o.visible = false;
      if (o instanceof T.Mesh) o.castShadow = true;
    });
    const thread = new T.Mesh(
      new T.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, 0.5, 0),
      new T.MeshBasicMaterial({ color: 0xffc9a8 }),
    );
    const knot = new T.Mesh(
      new T.TorusGeometry(0.07, 0.02, 8, 20),
      new T.MeshBasicMaterial({ color: 0xffc9a8 }),
    );
    place.add(part, thread, knot);
    return this.spring((v) => {
      part.position.y = v * LOOK.threads.lift;
      part.rotation.set(0, v * 0.35, v * 0.1);
      knot.position.y = part.position.y + top + 0.06;
      thread.position.y = knot.position.y;
      // A cleared part is let go: its thread is pulled back up, out of sight.
      thread.scale.set(1, 2.3 + (1 - v) * 8, 1);
      thread.visible = knot.visible = v > 0.04;
    });
  }

  private addTable(): void {
    const table = new T.Mesh(
      new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x3b3a36, roughness: 0.82 }),
    );
    table.receiveShadow = true;
    const lamp = new T.SpotLight(0xffe0b0, 2600, 0, 0.62, 0.9, 2);
    lamp.position.set(-3, 24, 5);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    lamp.shadow.bias = -0.0004;
    lamp.shadow.radius = 5;
    this.scene.add(table, lamp, lamp.target);
  }

  private addWire(at: T.Vector3[]): void {
    at.forEach((p) => (p.y = 0.02));
    if (this.idea === 'sheet') {
      const ink = new T.LineBasicMaterial({ color: 0x8e9a95 });
      this.scene.add(new T.Line(new T.BufferGeometry().setFromPoints(at), ink));
      return;
    }
    const curve = new T.CatmullRomCurve3(at, false, 'catmullrom', 0.08);
    const cord = new T.MeshStandardMaterial({ color: 0x101615, roughness: 0.6 });
    const wire = new T.Mesh(new T.TubeGeometry(curve, 60, 0.05, 8), cord);
    wire.castShadow = wire.receiveShadow = true;
    this.scene.add(wire);
  }
}

/** Push every point of a shape outward. */
function fatter(shape: T.BufferGeometry, by: number): T.BufferGeometry {
  const out = shape.clone();
  const [at, away] = [out.getAttribute('position'), out.getAttribute('normal')];
  for (let k = 0; k < at.count; k++)
    at.setXYZ(
      k,
      at.getX(k) + away.getX(k) * by,
      at.getY(k) + away.getY(k) * by,
      at.getZ(k) + away.getZ(k) * by,
    );
  return out;
}
