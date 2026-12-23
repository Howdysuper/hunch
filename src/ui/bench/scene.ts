/**
 * scene.ts
 * What it does: the bench itself: camera, light, cutting mat, trays, wires and the test probe.
 * Why it exists: it turns "who is still a suspect" into a picture.
 *
 * Doubt pulls the machine apart. Evidence puts it back together. A suspect floats above its
 * tray and leaves an empty hole in its own shape. A cleared part drops in and fills the hole.
 */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Look } from '../../builder/lookFor';
import type { Moment } from '../../game/round';
import type { Layout } from '../board/layout';
import { unitFor } from '../board/pictures';
import { makeBeam, makePieces } from './flashlight';
import { bar, makePart, paint, put, rod } from './kit';
import { Spring } from './spring';

const COLORS = { suspect: 0xe8592f, home: 0x2f7d5a, alive: 0x4fce93, current: 0x6fb0ff };
const HOLE = new T.MeshBasicMaterial({ color: 0x33403c });
const FADED = new T.Color(0x4a675c);

/** The camera looks down at this angle, through a long lens so labels never cover parts. */
const TILT = T.MathUtils.degToRad(43);
const LENS = 5;

/** How bright the room is, apart from the lamp. */
const ROOM_LIGHT = 0.5;

/** Seconds. The probe lands first, then parts move: cause, then effect. */
export const TIMING = { probe: 0.22, settle: 0.5, ripple: 0.07, alive: 0.9 };

/** What the bench needs to know to draw a machine. */
export interface Drawn {
  looks: readonly Look[];
  /** The flashlight has its own hand-made pieces. */
  flashlight: boolean;
}

interface Item {
  lift: Spring;
  fade: Spring;
  shine: Spring;
  ring: T.MeshBasicMaterial | null;
  depth: number;
}

interface Cord {
  from: number;
  curve: T.Curve<T.Vector3>;
  skin: T.MeshStandardMaterial;
  dots: T.Mesh[];
}

export class Bench {
  private readonly gl: T.WebGLRenderer;
  private readonly scene = new T.Scene();
  private readonly camera = new T.PerspectiveCamera(LENS, 1, 10, 1500);
  private readonly sun = new T.DirectionalLight(0xfff0d8, 2.4);
  private world = new T.Group();
  private springs: Spring[] = [];
  private items: Item[] = [];
  private cords: Cord[] = [];
  private probe!: { x: Spring; y: Spring; z: Spring; g: T.Group };
  private alive!: Spring;
  private onAlive: (a: number) => void = () => undefined;
  private plan!: Layout;
  private aimed = 0;
  private frame = 0;
  private last = 0;
  private clock = 0;
  private runsUntil = 0;
  private size = { w: 1, h: 1, unit: 1 };
  private drawn = 0;
  private quality: 'full' | 'light' | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    /** True if the device asks for less motion. */
    private readonly still: boolean,
  ) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.gl.toneMapping = T.ACESFilmicToneMapping;
    const soft = new T.PMREMGenerator(this.gl);
    this.scene.environment = soft.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = ROOM_LIGHT;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target, this.world);
  }

  /** Full quality has shadows and sharp edges. Light quality has neither. */
  setQuality(q: 'full' | 'light'): void {
    const changed = q !== this.quality;
    this.quality = q;
    this.gl.shadowMap.enabled = this.sun.castShadow = q === 'full';
    this.gl.setPixelRatio(q === 'full' ? Math.min(devicePixelRatio, 2) : 1);
    this.gl.setSize(this.size.w, this.size.h, false);
    if (changed) this.warmUp();
    this.wake();
  }

  /** Lay out a machine. `inset` is the space around the diagram, in pixels. */
  build(m: Drawn, plan: Layout, inset: number): void {
    this.clear();
    this.plan = plan;
    const [w, h] = [plan.width + 2 * inset, plan.height + 2 * inset];
    const unit = unitFor(plan, m.flashlight);
    this.size = { w, h, unit };
    this.gl.setSize(w, h, false);
    this.placeCamera();
    this.addMat();
    const at = (p: { x: number; y: number }): T.Vector3 => this.ground(p.x + inset, p.y + inset);

    this.alive = this.spring(0, TIMING.alive, (a) => this.onAlive(a));
    if (m.flashlight) this.addFlashlight(at, plan.between / unit);
    else {
      plan.spots.forEach((s) => this.addPart(m.looks[s.i] ?? 'box', at(s.stand), s.depth));
      plan.wires.forEach((wire) => this.addCord(wire.from, wire.at.map(at), 0.07));
    }
    this.addProbe();
    this.warmUp();
    this.wake();
  }

  /** Get everything ready to draw, hidden things too, so the first move does not stutter. */
  private warmUp(): void {
    this.gl.compile(this.scene, this.camera);
  }

  /** Show what the player knows now. `tested` is the part whose check just ran, if any. */
  know(now: Moment, first: boolean): void {
    const tested = !first && now.last?.kind === 'test' ? this.plan.spots[now.lastAt ?? -1] : null;
    if (tested) this.touch(tested.i);
    else this.probe.y.go(9);
    const from = this.plan.spots[now.lastAt ?? 0]?.depth ?? 0;
    this.items.forEach((item, i) => {
      const state = now.parts[i];
      const doubt = state === 'suspect' ? 1 : 0;
      const wait = (tested ? TIMING.probe : 0) + Math.abs(item.depth - from) * TIMING.ripple;
      item.lift.go(doubt, wait);
      item.fade.go(state === 'cleared' && !now.fixed ? 1 : 0, wait);
      item.shine.go(state === 'replaced' || state === 'fixed' ? 1 : 0);
      const color = now.fixed ? 'alive' : doubt ? 'suspect' : 'home';
      item.ring?.color.set(state === 'aside' && !now.fixed ? 0x8b9792 : COLORS[color]);
    });
    this.alive.go(now.fixed ? 1 : 0, 0.35);
    this.runsUntil = now.fixed && !first ? this.clock + 6 : 0;
    if (first || this.still) this.springs.forEach((s) => s.jump());
    this.wake();
  }

  /** Point at a check: current runs to it, and the suspects it covers dip toward home. */
  aim(mask: number, now: Moment): void {
    this.aimed = mask;
    this.items.forEach((item, i) => {
      if (now.parts[i] === 'suspect') item.lift.go((mask >> i) & 1 ? 0.55 : 1);
    });
    if (this.still) this.springs.forEach((s) => s.jump());
    this.wake();
  }

  /** Draw one frame and wait for it to finish. Returns milliseconds. */
  time(q: 'full' | 'light'): number {
    this.setQuality(q);
    const start = performance.now();
    this.draw();
    const gl = this.gl.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return performance.now() - start;
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.clear();
    this.scene.environment?.dispose();
    this.gl.dispose();
    this.gl.forceContextLoss();
  }

  // ---------- building ----------

  private spring(x: number, seconds: number, apply: (x: number) => void): Spring {
    const s = new Spring(x, seconds, apply);
    this.springs.push(s);
    return s;
  }

  private clear(): void {
    this.world.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      (o.geometry as T.BufferGeometry).dispose();
      if (o.material !== HOLE) (o.material as T.Material).dispose();
    });
    this.scene.remove(this.world);
    this.world = new T.Group();
    this.scene.add(this.world);
    this.springs = [];
    this.items = [];
    this.cords = [];
    this.onAlive = () => undefined;
  }

  /** Stand back far enough that one unit is `unit` pixels in the middle of the picture. */
  private placeCamera(): void {
    const { w, h, unit } = this.size;
    const away = h / unit / 2 / Math.tan(T.MathUtils.degToRad(LENS / 2));
    this.camera.aspect = w / h;
    this.camera.position.set(0, Math.sin(TILT) * away, Math.cos(TILT) * away);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    const [half, deep] = [w / unit / 2 + 1, h / unit / 2 / Math.sin(TILT) + 2];
    this.sun.position.set(-half * 0.5 - 3, 16, 5);
    this.sun.target.position.set(0, 0, 0);
    const reach = Math.hypot(half, deep) * 0.92;
    Object.assign(this.sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
    });
    Object.assign(this.sun.shadow.camera, { near: 1, far: 60 + reach });
    this.sun.shadow.camera.updateProjectionMatrix();
  }

  /** Where a point on the screen lands on the mat: aim a ray from the camera through it. */
  private ground(px: number, py: number): T.Vector3 {
    const { w, h } = this.size;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((px / w) * 2 - 1, 1 - (py / h) * 2), this.camera);
    const hit = new T.Vector3();
    ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0)), hit);
    return hit;
  }

  /** The cutting mat is the app's graph paper, made into a real thing. It lies on the page. */
  private addMat(): void {
    const { w, h } = this.size;
    const [near, far] = [this.ground(w - 10, h - 14), this.ground(w - 10, 8)];
    const [x, z0, z1, r] = [near.x, far.z, near.z, 0.35];
    const shape = new T.Shape();
    shape.moveTo(-x + r, -z1);
    shape.lineTo(x - r, -z1);
    shape.quadraticCurveTo(x, -z1, x, -z1 + r);
    shape.lineTo(x, -z0 - r);
    shape.quadraticCurveTo(x, -z0, x - r, -z0);
    shape.lineTo(-x + r, -z0);
    shape.quadraticCurveTo(-x, -z0, -x, -z0 - r);
    shape.lineTo(-x, -z1 + r);
    shape.quadraticCurveTo(-x, -z1, -x + r, -z1);
    const slab = new T.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
    const rubber = new T.MeshStandardMaterial({ map: matTexture(), roughness: 0.85 });
    const mat = put(this.world, slab.rotateX(-Math.PI / 2), rubber, 0, -0.12, 0);
    mat.castShadow = true;
    const paper = new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2);
    put(this.world, paper, new T.ShadowMaterial({ opacity: 0.28 }), 0, -0.125, 0);
  }

  private addPart(look: Look, at: T.Vector3, depth: number): void {
    const place = new T.Group();
    place.position.copy(at);
    put(
      place,
      rod(1, 0.08, 0.95),
      new T.MeshStandardMaterial({ color: 0xa9b5af, roughness: 0.5, metalness: 0.4 }),
      0,
      0.04,
    );
    const rim = new T.MeshBasicMaterial({ color: COLORS.suspect, toneMapped: false });
    put(place, new T.RingGeometry(1.02, 1.12, 64).rotateX(-Math.PI / 2), rim, 0, 0.02).castShadow =
      false;

    const part = makePart(look);
    // The hole is the part itself, squashed flat and painted dark.
    const hole = part.clone();
    hole.traverse((o) => {
      if (o instanceof T.Mesh)
        Object.assign(o, { material: HOLE, castShadow: false, userData: {} });
    });
    hole.scale.set(1.05, 0.002, 1.05);
    hole.position.y = 0.083;
    place.add(hole, part);
    this.world.add(place);

    this.items.push({
      depth,
      ring: rim,
      lift: this.spring(1, TIMING.settle, (v) => {
        part.position.set(0, 0.085 + v * 0.95, -v * 0.1);
        part.rotation.set(0, v * 0.22, v * 0.13);
      }),
      ...this.look([part]),
    });
  }

  /** How a part looks: faded once cleared, and shiny when it is new. */
  private look(groups: T.Group[]): Pick<Item, 'fade' | 'shine'> {
    const skins: { m: T.MeshStandardMaterial; color: T.Color; rough: number }[] = [];
    groups.forEach((g) =>
      g.traverse((o) => {
        if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
        skins.push({ m: o.material, color: o.material.color.clone(), rough: o.material.roughness });
      }),
    );
    return {
      fade: this.spring(0, TIMING.settle, (v) =>
        skins.forEach((s) => s.m.color.copy(s.color).lerp(FADED, v * 0.6)),
      ),
      shine: this.spring(0, 0.3, (v) =>
        skins.forEach((s) => (s.m.roughness = s.rough * (1 - v * 0.65))),
      ),
    };
  }

  private addCord(from: number, at: T.Vector3[], high: number): void {
    at.forEach((p) => (p.y = high));
    trim(at[0], at[1]);
    trim(at.at(-1), at.at(-2));
    const curve = new T.CatmullRomCurve3(at, false, 'catmullrom', 0.08);
    const skin = paint('black');
    skin.emissive.set(COLORS.current);
    skin.emissiveIntensity = 0;
    put(this.world, new T.TubeGeometry(curve, 24 * at.length, 0.06, 10), skin);
    const dots = [0, 1, 2, 3].map(() => {
      const dot = put(
        this.world,
        new T.SphereGeometry(0.1, 12, 10),
        new T.MeshBasicMaterial({ color: 0xbfe0ff, toneMapped: false }),
      );
      dot.visible = dot.castShadow = false;
      return dot;
    });
    // A small arrow at the test point. It shows which way the current runs, even at rest.
    const arrow = put(this.world, bar(0.2, 0.34, 0.01), 'brass');
    const middle = curve.getPoint(at.length > 2 ? 0.36 : 0.5);
    arrow.position.copy(middle);
    arrow.quaternion.setFromUnitVectors(
      new T.Vector3(1, 0, 0),
      curve.getTangent(at.length > 2 ? 0.36 : 0.5),
    );
    this.cords.push({ from, curve, skin, dots });
  }

  /** All five pieces slide along one line. */
  private addFlashlight(at: (p: { x: number; y: number }) => T.Vector3, apart: number): void {
    const { spots } = this.plan;
    const middle = at(spots[1]?.stand ?? { x: 0, y: 0 });
    const body = new T.Group();
    body.position.set(middle.x, 1, middle.z);
    this.world.add(body);
    const pieces = makePieces();
    const { mesh, set } = makeBeam();
    mesh.position.x = 2;
    const spot = new T.SpotLight(0xffe2ae, 0, 40, 0.4, 0.6, 1);
    spot.position.x = 1.9;
    spot.target.position.set(9, -1.4, 0);
    const lens = new T.PointLight(0xffd9a0, 0, 6);
    lens.position.x = 2.7;
    body.add(mesh, spot, spot.target, lens, ...pieces.map((p) => p.g));

    spots.forEach((s) => {
      const mine = pieces.filter((p) => p.part === s.i);
      this.items.push({
        depth: s.depth,
        ring: null,
        lift: this.spring(1, TIMING.settle * 1.3, (v) =>
          mine.forEach((p) =>
            p.g.position.set(p.home + v * ((s.i - 1) * apart + p.out - p.home), v * p.up, 0),
          ),
        ),
        ...this.look(mine.map((p) => p.g)),
      });
    });
    const [start, end] = [body.position.clone(), body.position.clone()];
    start.x -= apart * 1.3;
    end.x += apart * 1.3;
    this.cords = [];
    this.onAlive = (a) => {
      body.rotation.set(0, -a * 0.55, -a * 0.12);
      body.position.x = middle.x - a * 1.6;
      set(a);
      spot.intensity = a * 160;
      lens.intensity = a * 10;
      this.scene.environmentIntensity = ROOM_LIGHT * (1 - a * 0.62); // the room dims
      this.sun.intensity = 2.4 - a * 1.9;
    };
  }

  private addProbe(): void {
    const g = new T.Group();
    put(g, rod(0.01, 0.42, 0.055), 'steel', 0, 0.21);
    put(g, rod(0.17, 0.08), 'black', 0, 0.46);
    put(g, rod(0.1, 1.3, 0.14), 'red', 0, 1.1);
    g.rotation.set(0.35, 0, -0.38);
    this.world.add(g);
    this.probe = {
      g,
      x: this.spring(0, 0.3, (v) => (g.position.x = v)),
      y: this.spring(9, 0.3, (v) => {
        g.position.y = v;
        g.visible = v < 8;
      }),
      z: this.spring(0, 0.3, (v) => (g.position.z = v)),
    };
  }

  /** Bring the probe down on the wire that leaves part i. */
  private touch(i: number): void {
    const s = this.plan.spots[i];
    if (!s) return;
    const inset = (this.size.w - this.plan.width) / 2;
    const p = this.ground(s.probe.x + inset, s.probe.y + inset);
    this.probe.g.rotation.z = p.x > 0 ? 0.38 : -0.38; // lean in, so it is never cut off
    this.probe.x.go(p.x);
    this.probe.z.go(p.z);
    if (this.probe.y.x > 8) {
      this.probe.x.jump();
      this.probe.z.jump();
    }
    this.probe.y.go(this.items[0]?.ring && s.probe !== s.stand ? 0.12 : 1);
  }

  // ---------- drawing ----------

  /** Start the loop. It stops by itself when nothing moves, to save the battery. */
  private wake(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.clock += dt;
    let busy = false;
    for (let part = 0; part < 4; part++)
      for (const s of this.springs) if (s.step(dt / 4)) busy = true;
    this.flow(dt);
    this.draw();
    const running = this.clock < this.runsUntil || (this.aimed > 0 && this.cords.length > 0);
    this.frame = busy || (running && !this.still) ? requestAnimationFrame(this.tick) : 0;
  };

  /** Current in the wires, and everything that glows, turns or draws itself. */
  private flow(dt: number): void {
    const a = this.alive.x;
    for (const { from, curve, skin, dots } of this.cords) {
      const lit = a > 0.02 || ((this.aimed >> from) & 1) === 1;
      skin.emissiveIntensity = lit ? 0.55 : 0;
      skin.emissive.set(a > 0.02 ? COLORS.alive : COLORS.current);
      dots.forEach((dot, k) => {
        dot.visible = lit;
        curve.getPoint(this.still ? (k + 0.5) / 4 : (this.clock * 0.7 + k / 4) % 1, dot.position);
      });
    }
    this.world.traverse((o) => {
      const { glow, spin, draw } = o.userData as {
        glow?: number;
        spin?: 'x' | 'z';
        draw?: boolean;
      };
      if (spin && a > 0.3 && !this.still) o.rotation[spin] -= dt * 7 * a;
      if (!(o instanceof T.Mesh)) return;
      if (glow) (o.material as T.MeshStandardMaterial).emissiveIntensity = glow * a;
      if (draw) {
        const all = (o.geometry as T.BufferGeometry).index?.count ?? 0;
        (o.geometry as T.BufferGeometry).setDrawRange(0, Math.floor((all * a) / 3) * 3);
      }
    });
  }

  private draw(): void {
    this.gl.render(this.scene, this.camera);
    // The tests read this count, to prove that a bench at rest draws nothing.
    this.gl.domElement.dataset.frames = String(++this.drawn);
  }
}

/** Move the end of a wire toward its neighbor, so it stops at the edge of the tray. */
function trim(end: T.Vector3 | undefined, next: T.Vector3 | undefined): void {
  if (end && next) end.addScaledVector(next.clone().sub(end).normalize(), 0.98);
}

/** Green rubber with a printed grid: thin lines, and a bolder one every four. */
function matTexture(): T.CanvasTexture {
  const [size, squares] = [1024, 8];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = '#1b4a3e';
    c.fillRect(0, 0, size, size);
    for (let k = 0; k < 9000; k++) {
      c.fillStyle = k % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)';
      c.fillRect(Math.random() * size, Math.random() * size, 3, 3);
    }
    for (let k = 0; k <= squares; k++) {
      const at = (k * size) / squares;
      c.fillStyle = k % 4 ? 'rgba(225,238,220,.16)' : 'rgba(225,238,220,.4)';
      c.fillRect(at - 1.5, 0, 3, size);
      c.fillRect(0, at - 1.5, size, 3);
    }
  }
  const t = new T.CanvasTexture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(1 / 4, 1 / 4); // one texture covers four units
  t.anisotropy = 8;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
