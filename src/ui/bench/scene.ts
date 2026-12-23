/**
 * scene.ts
 * What it does: the bench itself. It places the parts, moves them when you learn something, and
 * decides when to draw.
 * Why it exists: it turns "who is still a suspect" into a picture.
 *
 * Doubt pulls the machine apart. Evidence puts it back together. A suspect floats above its foam
 * and leaves a bright hole in its own shape. A cleared part drops in and fills the hole.
 */
import * as T from 'three';
import type { Look } from '../../builder/lookFor';
import type { Moment, PartState } from '../../game/round';
import type { Layout } from '../board/layout';
import { unitFor } from '../board/pictures';
import { Cord, Probe, testPoint } from './cords';
import { makeBeam, makePieces } from './flashlight';
import { makePart } from './kit';
import { MACHINES, makeMachine } from './machines';
import { roomToReflect } from './paint';
import { EXPOSURES, Photo } from './photo';
import { LENS, Rig, type View } from './rig';
import { addBench, addMat, addWall, clutter, Daylight, MAT } from './room';
import { fuse, type Act } from './shapes';
import { Spring } from './spring';
import { COLORS, FOAM, makeTray } from './tray';

/** Seconds. The probe lands first, then parts move: cause, then effect. */
export const TIMING = { probe: 0.24, settle: 0.62, ripple: 0.07, swap: 1.05, alive: 1.1 };

/** After a repair, the machine runs for this many seconds. Then it stops, to save the battery. */
const RUNS_FOR = 16;
/** Current runs along the wires for this long after you point at a check. */
const FLOWS_FOR = 4;

/** The share of the pixels to drop when it is slow, and the smallest share. */
const STEP = 0.15;
const LEAST = 0.6;

/** What the bench needs to know to draw a machine. */
export interface Drawn {
  /** The name of the case, to find its whole machine. */
  id: string;
  looks: readonly Look[];
  /** The part that is not working. */
  dead: number;
  /** For each check, the part whose wire it is on. */
  checksAt: readonly number[];
  /** The flashlight has its own hand-made pieces. */
  flashlight: boolean;
}

/** The size of the picture, and where the diagram starts inside it. In pixels. */
export interface Frame {
  w: number;
  h: number;
  left: number;
  top: number;
}

/** How far each label has to move to stay with its part. Null when the camera is at home. */
export type Follow = { x: number; y: number; size: number }[] | null;

export interface Told {
  /** The camera moved. */
  follow: (moves: Follow) => void;
  /** The camera left home, or came back. */
  away: (away: boolean) => void;
}

interface Item {
  depth: number;
  lift: Spring;
  swap: Spring;
  hover: Spring;
  fade: Spring;
  /** Change the color of the edge smoothly. */
  tint: (color: number) => void;
  state: PartState;
}

interface Skin {
  m: T.MeshStandardMaterial;
  color: T.Color;
}

const GONE = new T.Color(0x7d8a86);
/** Clears the graphics chip's memory of a shape, unless it is a paint that all parts share. */
const scrap = (o: T.Object3D): void => {
  if (o instanceof T.Mesh) (o.geometry as T.BufferGeometry).dispose();
};

export class Bench {
  private readonly gl: T.WebGLRenderer;
  private readonly photo: Photo;
  private readonly scene = new T.Scene();
  private readonly rig = new Rig();
  private readonly day: Daylight;
  private world = new T.Group();
  /** Everything that never moves. At the end it is joined into as few pieces as possible. */
  private fixed = new T.Group();
  /** The whole machine at the back. Out of sight at home, so it is only drawn when you look. */
  private hero: T.Object3D | null = null;
  /** Lights whose shadows only need drawing again when something moved. */
  private shades: T.LightShadow[] = [];
  private springs: Spring[] = [];
  private items: Item[] = [];
  private cords: Cord[] = [];
  private lamps: { ring: T.MeshStandardMaterial; check: number }[] = [];
  private acts: Act[] = [];
  private probe!: Probe;
  private alive!: Spring;
  private flowing!: Spring;
  private onAlive: (on: number) => void = () => undefined;
  private plan!: Layout;
  private frameSize: Frame = { w: 1, h: 1, left: 0, top: 0 };
  /** The ground point under each part, and how large things are drawn there. */
  private anchors: { at: T.Vector3; size: number }[] = [];
  private reward: Partial<View> = {};
  private aimed = 0;
  /** Seconds since the current started to run. */
  private flowed = 0;
  private wasAway = false;
  /** The camera is home, and has stopped. */
  private exact = true;

  private loop = 0;
  private last = 0;
  private runTime = 0;
  private keep = 0;
  private slow = 16;
  private moved = 0;
  private quality: 'full' | 'light' | null = null;
  /** False until we know that this device can draw the bench. Until then, nothing is drawn. */
  private shown = false;
  /** True when the last moving picture still shows how things are. */
  private fresh = false;
  private compiling: Promise<unknown> = Promise.resolve();
  private gone = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    /** True if the device asks for less motion. */
    private readonly still: boolean,
    private readonly tell: Told,
  ) {
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      stencil: true,
      powerPreference: 'high-performance',
    });
    this.gl.toneMapping = T.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.08;
    this.gl.shadowMap.type = T.PCFShadowMap;
    this.gl.localClippingEnabled = true;
    this.gl.setClearColor(0x15100c);
    this.photo = new Photo(this.gl);
    const mirror = new T.PMREMGenerator(this.gl);
    this.scene.environment = mirror.fromScene(roomToReflect(), 0.015).texture;
    // Turn around, and you see the same room that the metal reflects, out of focus.
    this.scene.background = this.scene.environment;
    this.scene.backgroundBlurriness = 0.32;
    mirror.dispose();
    this.scene.fog = new T.Fog(0x15100c, 70, 170);
    this.day = new Daylight(this.scene);
    this.scene.add(this.world);
  }

  /** Full quality has soft shadows, glow and long photos. Light quality has none of them. */
  setQuality(q: 'full' | 'light'): void {
    if (q !== this.quality) {
      this.use(q);
      this.warmUp();
    }
    this.shown = true;
    this.wake();
  }

  private use(q: 'full' | 'light'): void {
    this.quality = q;
    this.gl.shadowMap.enabled = q === 'full';
    this.fitCanvas();
  }

  private fitCanvas(): void {
    const sharp =
      this.quality === 'full' ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, 1);
    this.gl.setPixelRatio(sharp);
    this.gl.setSize(this.frameSize.w, this.frameSize.h, false);
    if (this.quality === 'full') this.photo.resize(this.canvas.width, this.canvas.height);
  }

  /** Lay out a machine. */
  build(m: Drawn, plan: Layout, frame: Frame): void {
    this.clear();
    this.plan = plan;
    this.frameSize = frame;
    const unit = unitFor(plan, m.flashlight);
    this.rig.fit(frame.w, frame.h, unit);
    this.fitCanvas();
    const at = (p: { x: number; y: number }): T.Vector3 =>
      this.ground(p.x + frame.left, p.y + frame.top);
    this.anchors = plan.spots.map((s) => {
      const point = at(s.stand);
      return { at: point, size: this.sizeAt(point) };
    });

    const { back, front } = this.addRoom(frame);
    this.alive = this.spring(0, TIMING.alive, (a) => this.onAlive(a));
    this.flowing = this.spring(0, 0.22, () => undefined);
    if (m.flashlight) this.addFlashlight(plan.between / unit);
    else this.addParts(m, at);
    this.addMachine(m, back);
    this.addClutter(unit, front, at);
    fuse(this.fixed);
    this.probe = new Probe(this.world, (x, s, f) => this.spring(x, s, f));
    this.probe.anchor.set(this.ground(frame.w, 0).x + 3, 0.05, back + 3);

    this.world.traverse((o) => {
      const { act } = o.userData as { act?: Act };
      if (act) this.acts.push(act);
    });
    this.acts.forEach((act) => act(0, 0));
    if (this.quality) this.warmUp();
    this.tell.follow(null);
    this.wake();
  }

  /** Get everything ready to draw, hidden things too, so the first move does not stutter. */
  private warmUp(): void {
    for (const long of [true, false]) {
      this.day.sky.visible = long; // the sky's own light is only used in long photos
      this.gl.compile(this.scene, this.rig.camera);
    }
  }

  /** Show what the player knows now. The first time, go straight to how things are. */
  know(now: Moment, first: boolean, celebrate: boolean, intro = false): void {
    const tested = !first && now.last?.kind === 'test' ? this.plan.spots[now.lastAt ?? -1] : null;
    if (tested) this.touch(tested.i);
    else this.probe.y.go(12);
    const from = this.plan.spots[now.lastAt ?? 0]?.depth ?? 0;
    this.items.forEach((item, i) => {
      const state = now.parts[i] ?? 'aside';
      const isNew = state === 'replaced' || state === 'fixed';
      const swapped = isNew && item.state !== state && !first;
      const wait = (tested ? TIMING.probe : 0) + Math.abs(item.depth - from) * TIMING.ripple;
      const doubt = state === 'suspect' && !now.fixed ? 1 : 0;
      item.lift.go(doubt, swapped ? TIMING.swap * 0.5 : wait);
      item.fade.go(state === 'cleared' && !now.fixed ? 1 : 0, wait);
      if (swapped) item.swap.go(item.swap.goal + 1);
      item.tint(
        now.fixed
          ? COLORS.alive
          : doubt
            ? COLORS.suspect
            : state === 'aside'
              ? COLORS.aside
              : COLORS.home,
      );
      item.state = state;
    });
    for (const { ring, check } of this.lamps) {
      const reading = now.readings[check] ?? null;
      const color = reading === 'good' ? COLORS.alive : COLORS.suspect;
      ring.color.set(reading ? color : 0xdfe8ea);
      ring.emissive.set(reading ? color : 0);
      ring.emissiveIntensity = reading ? 1.6 : 0;
    }
    this.alive.go(now.fixed ? 1 : 0, now.fixed && !first ? 0.75 : 0);
    this.runTime = 0;
    if (now.fixed && celebrate) this.rig.go(this.framed(this.reward), 2.4);
    else if (!first && !this.rig.isHome) this.rig.goHome(1.1);
    if (first || this.still) this.finish();
    // The first time you see a machine, it comes apart in front of you.
    if (intro && !this.still && !now.last)
      this.items.forEach((item) => {
        const { goal } = item.lift;
        item.lift.go(0);
        item.lift.jump();
        item.lift.go(goal, 0.15 + item.depth * 0.06);
      });
    this.wake();
  }

  /** Point at a check: current runs to it, and the suspects it covers dip toward home. */
  aim(mask: number, now: Moment): void {
    if (mask) this.aimed = mask;
    this.flowing.go(mask ? 1 : 0);
    this.flowed = 0;
    this.items.forEach((item, i) => {
      if (now.parts[i] === 'suspect' && !now.fixed) item.lift.go((mask >> i) & 1 ? 0.5 : 1);
    });
    if (this.still) this.finish();
    this.wake();
  }

  /** Point at a part: it turns a little, to show itself. Null points at nothing. */
  point(part: number | null): void {
    this.items.forEach((item, i) => item.hover.go(i === part ? 1 : 0));
    if (this.still) this.finish();
    this.wake();
  }

  // ---------- looking around ----------

  drag(dx: number, dy: number): void {
    this.rig.drag(dx, dy);
    this.look();
  }
  fling(vx: number, vy: number): void {
    if (!this.still) this.rig.fling(vx, vy);
    this.look();
  }
  zoom(by: number): void {
    this.rig.zoom(by);
    this.look();
  }
  /** One press of a button: an eighth of a turn. */
  turn(side: 1 | -1): void {
    const { turn } = this.rig.now;
    this.rig.go({ turn: turn + (side * Math.PI) / 4 }, 0.8);
    this.look();
  }
  home(): void {
    this.rig.goHome();
    this.look();
  }
  private look(): void {
    if (this.still) this.finish();
    this.wake();
  }

  /** The part under a point of the picture, if there is one. */
  partAt(px: number, py: number): number | null {
    const { w, h } = this.frameSize;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((px / w) * 2 - 1, 1 - (py / h) * 2), this.rig.camera);
    let best: { i: number; far: number } | null = null;
    this.anchors.forEach(({ at, size }, i) => {
      const middle = at.clone().setY(0.75 * size);
      const far = ray.ray.distanceToPoint(middle);
      if (far < 0.95 * size && (!best || far < best.far)) best = { i, far };
    });
    return (best as { i: number } | null)?.i ?? null;
  }

  /**
   * Draw one frame and wait for it to finish. Returns milliseconds. The first time, the graphics
   * chip has to get its programs ready. That can take a second, so it happens in the background
   * and the page never freezes.
   */
  async time(q: 'full' | 'light'): Promise<number> {
    if (q !== this.quality) {
      this.use(q);
      const jobs = [true, false].map((long) => {
        this.day.sky.visible = long; // the sky's own light is only used in long photos
        return this.gl.compileAsync(this.scene, this.rig.camera);
      });
      this.compiling = Promise.all(jobs);
      await this.compiling;
    }
    if (this.gone) return Infinity;
    const start = performance.now();
    this.draw();
    const gl = this.gl.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return performance.now() - start;
  }

  dispose(): void {
    this.gone = true;
    this.shown = false;
    cancelAnimationFrame(this.loop);
    // Programs may still be getting ready. Wait, or they would look for things that are gone.
    void this.compiling.finally(() => {
      this.clear();
      this.day.dispose();
      this.photo.dispose();
      this.scene.environment?.dispose();
      this.gl.dispose();
      this.gl.forceContextLoss();
    });
  }

  // ---------- building ----------

  private spring(x: number, seconds: number, apply: (x: number) => void): Spring {
    const s = new Spring(x, seconds, apply);
    this.springs.push(s);
    return s;
  }

  private clear(): void {
    this.world.traverse(scrap);
    this.cords.forEach((c) => c.dispose());
    this.scene.remove(this.world);
    this.world = new T.Group();
    this.fixed = new T.Group();
    this.hero = null;
    this.shades = [this.day.sun.shadow];
    this.world.add(this.fixed);
    this.scene.add(this.world);
    [this.springs, this.items, this.cords, this.lamps, this.acts] = [[], [], [], [], []];
    this.onAlive = () => undefined;
    this.day.dim(1);
  }

  /** Where a point on the picture lands on the mat: aim a ray from the camera through it. */
  private ground(px: number, py: number): T.Vector3 {
    const { w, h } = this.frameSize;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((px / w) * 2 - 1, 1 - (py / h) * 2), this.rig.camera);
    const hit = new T.Vector3();
    ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0)), hit);
    return hit;
  }

  /** Far things look smaller. Make them that much larger, so every part gets the same space. */
  private sizeAt(point: T.Vector3): number {
    const { camera, home } = this.rig;
    return -point.clone().applyMatrix4(camera.matrixWorldInverse).z / home.away;
  }

  private addRoom({ w, h }: Frame): { back: number; front: number } {
    const [near, far] = [this.ground(w, h), this.ground(w, 0)];
    const edge = Math.min(0.7, far.x * 0.05);
    const deep = near.z - far.z - 2 * edge;
    const mat = new T.Group();
    addMat(mat, Math.max(4, near.x * 2 - 2 * edge), deep);
    mat.position.z = (near.z + far.z) / 2;
    this.fixed.add(mat);
    const back = far.z - 6;
    addBench(this.fixed, back - 5, near.z + 7);
    addWall(this.fixed, back - 5);
    this.day.aim(Math.max(far.x, near.z - far.z) * 0.78 + 5);
    return { back, front: near.z };
  }

  private addParts(m: Drawn, at: (p: { x: number; y: number }) => T.Vector3): void {
    const { spots, wires } = this.plan;
    spots.forEach((s) => {
      const { at: point, size } = this.anchors[s.i] ?? { at: at(s.stand), size: 1 };
      this.addPart(m.looks[s.i] ?? 'box', point, size, s.i, s.depth);
    });
    for (const wire of wires) {
      const corners = wire.at.map((p) => at(p).setY(0.08));
      this.trim(corners[0], corners[1], wire.from);
      this.trim(corners.at(-1), corners.at(-2), wire.to);
      this.cords.push(new Cord(this.fixed, wire.from, corners));
    }
    m.checksAt.forEach((i, check) => {
      const s = spots[i];
      if (s && s.probe !== s.stand)
        this.lamps.push({ ring: testPoint(this.fixed, at(s.probe).setY(0.02)), check });
    });
  }

  /** Move the end of a wire to the edge of its foam. */
  private trim(end: T.Vector3 | undefined, next: T.Vector3 | undefined, part: number): void {
    const size = this.anchors[part]?.size ?? 1;
    if (end && next)
      end.add(
        next
          .clone()
          .sub(end)
          .setLength((FOAM.w / 2) * size + 0.02),
      );
  }

  private addPart(look: Look, at: T.Vector3, size: number, i: number, depth: number): void {
    const part = makePart(look);
    const tray = makeTray(part, i + 1);
    const holder = new T.Group().add(part);
    for (const g of [tray.g, holder]) {
      g.position.copy(at);
      g.scale.setScalar(size);
    }
    this.fixed.add(tray.g);
    this.world.add(holder);
    const skins = this.ownPaint([part]);

    const now = { lift: 1, swap: 0, hover: 0 };
    const pose = (): void => {
      const { lift, swap, hover } = now;
      const out = swap % 1; // 0 is on the bench, and 0.5 is up and away
      const hop = Math.sin(out * Math.PI);
      part.position.set(0, 0.05 + lift * 0.98 + hover * 0.16 + hop * 3.6, -lift * 0.12 - hop * 1.6);
      const loose = 0.12 + lift * 0.5; // a part that sits in its foam cannot turn much
      part.rotation.set(hover * 0.12, lift * 0.24 + hover * loose + out * 2 * Math.PI, lift * 0.1);
      for (const { m } of skins) m.envMapIntensity = 1 + hop * 0.6;
    };
    this.items.push({
      depth,
      state: 'suspect',
      lift: this.spring(1, TIMING.settle, (v) => ((now.lift = v), pose())),
      swap: this.spring(0, TIMING.swap, (v) => ((now.swap = v), pose())),
      hover: this.spring(0, 0.4, (v) => ((now.hover = v), pose())),
      fade: this.fading(skins),
      tint: this.tinting(tray.rim),
    });
  }

  /** Give a part its own copy of every paint, so that it can fade by itself. */
  private ownPaint(groups: T.Object3D[]): Skin[] {
    const copies = new Map<T.Material, T.MeshStandardMaterial>();
    for (const g of groups)
      g.traverse((o) => {
        if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
        const old = o.material;
        if (old.name === 'lamp' || old.transparent) return; // these change by themselves
        const copy = copies.get(old) ?? old.clone();
        copies.set(old, copy);
        o.material = copy;
      });
    return [...copies.values()].map((m) => ({ m, color: m.color.clone() }));
  }

  /** A cleared part loses some of its color. It is not interesting any more. */
  private fading(skins: Skin[]): Spring {
    return this.spring(0, TIMING.settle, (v) =>
      skins.forEach((s) => s.m.color.copy(s.color).lerp(GONE, v * 0.3)),
    );
  }

  private tinting(rim: T.MeshStandardMaterial): (color: number) => void {
    const [from, to] = [new T.Color(COLORS.suspect), new T.Color(COLORS.suspect)];
    const apply = (v: number): void => {
      rim.color.copy(from).lerp(to, v);
      rim.emissive.copy(rim.color);
    };
    const mix = this.spring(1, 0.5, apply);
    return (color) => {
      if (to.getHex() === new T.Color(color).getHex()) return;
      from.copy(rim.color);
      to.set(color);
      mix.go(0);
      mix.jump();
      mix.go(1);
    };
  }

  /** All five pieces slide along one line. */
  private addFlashlight(apart: number): void {
    const { spots } = this.plan;
    const { at: middle, size } = this.anchors[1] ?? { at: new T.Vector3(), size: 1 };
    const body = new T.Group();
    body.position.set(middle.x, 0.95 * size, middle.z);
    body.scale.setScalar(size);
    body.rotation.order = 'YXZ';
    this.world.add(body);
    const pieces = makePieces();
    const { mesh, set } = makeBeam();
    mesh.position.x = 2.1;
    const spot = new T.SpotLight(0xffdca6, 0, 0, 0.29, 0.55, 0.35);
    spot.position.x = 1.7;
    spot.target.position.set(12, 0, 0);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.camera.near = 1.2;
    spot.shadow.bias = -0.002;
    this.shades.push(spot.shadow);
    const inside = new T.PointLight(0xffd9a0, 0, 5, 1.5);
    inside.position.x = 1.95;
    body.add(mesh, spot, spot.target, inside, ...pieces.map((p) => p.g));

    spots.forEach((s) => {
      const mine = pieces.filter((p) => p.part === s.i);
      const skins = this.ownPaint(mine.map((p) => p.g));
      const now = { lift: 1, hover: 0, swap: 0 };
      const pose = (): void => {
        const hop = Math.sin((now.swap % 1) * Math.PI);
        for (const p of mine) {
          const x = p.home + now.lift * ((s.i - 1) * (apart / size) + p.out - p.home);
          p.g.position.set(x, now.lift * p.up + hop * 3 + now.hover * 0.14, -hop * 1.5);
          p.g.rotation.x = now.hover * 0.35 + (now.swap % 1) * 2 * Math.PI;
        }
      };
      this.items.push({
        depth: s.depth,
        state: 'suspect',
        lift: this.spring(1, TIMING.settle * 1.4, (v) => ((now.lift = v), pose())),
        swap: this.spring(0, TIMING.swap, (v) => ((now.swap = v), pose())),
        hover: this.spring(0, 0.4, (v) => ((now.hover = v), pose())),
        fade: this.fading(skins),
        tint: () => undefined,
      });
    });
    this.reward = { x: middle.x + 0.6, y: 3.1, z: middle.z - 6, turn: 0.62, tilt: 0.17, away: 11 };
    this.onAlive = (a) => {
      // Pick it up, turn it toward the wall, and switch it on.
      const lit = Math.max(0, a * 1.6 - 0.6);
      body.rotation.set(0, a * (Math.PI / 2 + 0.1), a * 0.17);
      body.position.y = 0.95 * size + a * 1.1;
      set(lit);
      spot.intensity = lit * 60;
      inside.intensity = lit * 14;
      this.day.dim(1 - a * 0.86);
    };
  }

  /** The whole machine stands at the back. Without one, the part that was dead is the star. */
  private addMachine(m: Drawn, back: number): void {
    if (m.flashlight) return;
    const recipe = MACHINES[m.id];
    const whole = makeMachine(m.id);
    if (!recipe || !whole) {
      const { at, size } = this.anchors[m.dead] ?? { at: new T.Vector3(), size: 1 };
      this.reward = { x: at.x, y: 0.7 * size, z: at.z, turn: -0.45, tilt: 0.4, away: 4.6 };
      this.onAlive = (a) => this.day.dim(1 - a * 0.3);
      return;
    }
    whole.position.set(0, -MAT, back);
    this.world.add(whole);
    this.hero = whole;
    this.reward = { x: 0, y: recipe.high, z: back, turn: -0.4, tilt: 0.2, away: recipe.tall };
    this.onAlive = (a) => this.day.dim(1 - a * recipe.dark);
  }

  /** `away` in a reward is how many units tall the view is. Turn that into a distance. */
  private framed(view: Partial<View>): Partial<View> {
    const { w, h } = this.frameSize;
    const tall = Math.max(view.away ?? 6, 8.4 / (w / h));
    const y = (view.y ?? 0) - tall * 0.05; // a little higher, so that the buttons do not cover it
    return { ...view, y, away: tall / 2 / Math.tan(T.MathUtils.degToRad(LENS / 2)) };
  }

  /** Tools go in cells that no part uses, and beside the diagram if there is room. */
  private addClutter(
    unit: number,
    front: number,
    at: (p: { x: number; y: number }) => T.Vector3,
  ): void {
    const { spots, box, between, rows, height, width } = this.plan;
    const places: { x: number; z: number; wide: number }[] = [];
    const lefts = [...new Set(spots.map((s) => s.x))];
    const tops = [...new Set(spots.map((s) => s.y))];
    for (const y of tops)
      for (const x of lefts)
        if (!spots.some((s) => s.x === x && s.y === y)) {
          const p = at({ x: x + box.w / 2, y: y + (height / rows) * 0.52 });
          places.push({ x: p.x, z: p.z, wide: Math.min(box.w, height / rows) / unit });
        }
    const side = Math.min(...lefts);
    const room = (side + this.frameSize.left) / unit;
    if (room > 2.4 && width > 0)
      for (const x of [
        side - (side + this.frameSize.left) / 2,
        width - side + (side + this.frameSize.left) / 2,
      ]) {
        const p = at({ x, y: height * 0.62 });
        places.push({ x: p.x, z: p.z, wide: Math.min(room, between / unit) });
      }
    const back = this.ground(0, 0).z;
    places.push(
      { x: -5.6, z: back - 2.6, wide: 3 },
      { x: 5.4, z: back - 2.2, wide: 3 },
      { x: 7.6, z: back - 4, wide: 2 },
    );
    places.push({ x: 4.5, z: front + 3, wide: 2 }, { x: -6, z: front + 3.4, wide: 2 });
    clutter(this.fixed, places);
  }

  /** Bring the probe down on the wire that leaves part i. */
  private touch(i: number): void {
    const s = this.plan.spots[i];
    if (!s) return;
    const { left, top } = this.frameSize;
    const p = this.ground(s.probe.x + left, s.probe.y + top);
    const onPart = s.probe === s.stand;
    this.probe.lean(p.x > this.ground(left + this.plan.width, 0).x * 0.7 ? 1 : -1);
    this.probe.x.go(p.x);
    this.probe.z.go(p.z);
    if (this.probe.y.x > 11) {
      this.probe.x.jump();
      this.probe.z.jump();
      this.probe.y.go(5);
      this.probe.y.jump();
    }
    this.probe.y.go(onPart ? 0.9 : this.items.length && this.cords.length ? 0.36 : 1.3);
  }

  // ---------- drawing ----------

  /** Skip every movement. Used for "reduce motion". */
  private finish(): void {
    this.springs.forEach((s) => s.jump());
    this.rig.jump();
    if (this.alive.x > 0) this.runTime = RUNS_FOR * 0.6;
    this.acts.forEach((act) => act(this.runTime, this.alive.x));
    this.current(0);
    this.reshade();
    this.sayWhere();
  }

  /** Start the loop. It stops by itself when nothing moves, to save the battery. */
  private wake(): void {
    this.fresh = false;
    if (this.quality === 'full' && this.photo.count > 0) {
      this.keep = this.still ? 0 : 1; // fade from the long photo into the moving picture
      this.photo.count = 0;
    }
    if (this.loop || !this.shown) return;
    this.last = performance.now();
    this.canvas.dataset.resting = 'false';
    this.loop = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    const passed = Math.max(0, now - this.last);
    const dt = Math.min(0.05, passed / 1000);
    this.last = now;
    const busy = this.move(dt);
    if (busy || this.photo.count === 0) this.pace(passed);
    let more = busy;
    // The long photo fades in over the last moving picture, so that one has to be right first.
    if (busy || !this.fresh) {
      this.draw();
      this.fresh = true;
      more ||= this.quality === 'full';
    } else more = this.quality === 'full' && this.develop();
    this.canvas.dataset.resting = String(!more);
    this.loop = more ? requestAnimationFrame(this.tick) : 0;
  };

  /** Move everything forward in time. Returns true while anything is still moving. */
  private move(dt: number): boolean {
    let [busy, shapes] = [false, false];
    const steps = 4;
    let looked = false;
    for (let k = 0; k < steps; k++) {
      for (const s of this.springs) if (s.step(dt / steps)) busy = shapes = true;
      if (this.rig.step(dt / steps)) looked = true;
    }
    if (looked) this.sayWhere();
    // The current runs for a few seconds, then stands still, so that the bench can rest.
    this.flowed += dt;
    const running = this.flowing.goal > 0 && !this.still && this.flowed < FLOWS_FOR;
    this.current(dt * Math.min(1, Math.max(0, FLOWS_FOR - this.flowed)));
    const on = this.alive.x;
    if (on > 0 && !this.still && this.runTime < RUNS_FOR) {
      const left = RUNS_FOR - this.runTime;
      this.runTime += dt * Math.min(1, left / 2 + 0.02); // slow down gently at the end
      this.acts.forEach((act) => act(this.runTime, on));
      busy = shapes = true;
    }
    if (shapes) this.reshade();
    const moving = busy || looked || (running && this.cords.length > 0);
    // When the camera moves, let go of the old photo faster, or you would see everything twice.
    if (moving) this.keep *= Math.exp(-dt / (looked ? 0.02 : 0.05));
    if (this.keep < 0.01) this.keep = 0;
    return moving;
  }

  /** Something moved, so its shadow has to be drawn again. */
  private reshade(): void {
    for (const shadow of this.shades) {
      shadow.autoUpdate = false;
      shadow.needsUpdate = true;
    }
  }

  private current(dt: number): void {
    const on = this.alive.x;
    for (const cord of this.cords) {
      const aimed = (this.aimed >> cord.from) & 1 ? this.flowing.x : 0;
      cord.flow(Math.max(on * 0.8, aimed), on, this.still ? 0 : dt * (1.1 + on));
    }
  }

  /**
   * On a slow computer, draw fewer pixels while things move. At rest, always draw them all. If
   * fewer pixels did not help, something else is slow, such as a battery saver that only allows
   * 30 pictures a second. Then go back, and stop trying.
   */
  private pace(ms: number): void {
    if (this.quality !== 'full' || ms > 200 || this.settled) return;
    this.slow += (Math.min(ms, 50) - this.slow) * 0.06; // one long pause does not count for much
    if (++this.since < 40) return;
    if (this.since === 40 && this.slowBefore && this.slow > this.slowBefore * 0.94) {
      this.share = Math.min(1, this.share + STEP);
      this.settled = true;
    } else if (this.slow > 20 && this.share > LEAST) {
      this.slowBefore = this.slow;
      this.share -= STEP;
      this.since = 0;
    }
    this.canvas.dataset.share = this.share.toFixed(2);
  }
  private share = 1;
  /** Frames since the last change, the pace before it, and whether we have stopped trying. */
  private since = 0;
  private slowBefore = 0;
  private settled = false;

  /** One picture for the long photo. Returns false when it is finished. */
  private develop(): boolean {
    const { photo, day, rig, gl } = this;
    const k = photo.count;
    const [w, h] = [this.canvas.width, this.canvas.height];
    const golden = k * 2.39996;
    const { x, y, z, away } = rig.now;
    const middle = new T.Vector3(x, 0, z);
    day.scatter(k, EXPOSURES, middle);
    this.reshade();
    const { camera } = rig;
    const place = camera.position.clone();
    // The camera's lens is a disc too. Away from home, that blurs what is near and far.
    const lens = rig.isHome ? 0 : Math.sqrt((k + 0.5) / EXPOSURES) * away * 0.0045;
    camera.translateX(Math.cos(golden) * lens);
    camera.translateY(Math.sin(golden) * lens);
    camera.lookAt(x, y, z);
    camera.setViewOffset(w, h, ((k * 0.7549) % 1) - 0.5, ((k * 0.5698) % 1) - 0.5, w, h);
    camera.updateMatrixWorld();
    photo.expose(this.scene, camera, this.shine());
    camera.clearViewOffset();
    camera.position.copy(place);
    camera.lookAt(x, y, z);
    camera.updateMatrixWorld();
    day.quick();
    this.reshade();
    gl.setRenderTarget(null);
    this.canvas.dataset.exposed = String(photo.count);
    return photo.count < EXPOSURES;
  }

  private shine(): number {
    return Math.max(this.alive.x, this.flowing.x * 0.6);
  }

  private draw(): void {
    if (this.hero) this.hero.visible = !this.exact || this.alive.x > 0;
    if (this.quality === 'full') {
      this.photo.setShare(this.share);
      this.photo.snap(this.scene, this.rig.camera, this.shine(), this.keep);
    } else {
      this.gl.setRenderTarget(null);
      this.gl.render(this.scene, this.rig.camera);
    }
    // The tests read this count, to prove that a bench at rest draws nothing.
    this.canvas.dataset.frames = String(++this.moved);
  }

  /** Tell the page where the labels should be now. */
  private sayWhere(): void {
    const { camera, home, isHome } = this.rig;
    const { w, h, left, top } = this.frameSize;
    const { tilt, turn, x, z } = this.rig.now;
    const exact =
      isHome &&
      Math.abs(tilt - home.tilt) + Math.abs(Math.sin(turn / 2)) + Math.abs(x) + Math.abs(z) < 0.004;
    this.exact = exact;
    if (exact) this.tell.follow(null);
    else
      this.tell.follow(
        this.plan.spots.map((s) => {
          const { at, size } = this.anchors[s.i] ?? { at: new T.Vector3(), size: 1 };
          const p = at.clone().project(camera);
          const far = -at.clone().applyMatrix4(camera.matrixWorldInverse).z;
          return {
            x: ((p.x + 1) / 2) * w - left - s.stand.x,
            y: ((1 - p.y) / 2) * h - top - s.stand.y,
            size: Math.max(0.2, (home.away * size) / far),
          };
        }),
      );
    if (this.wasAway !== !isHome) {
      this.wasAway = !isHome;
      this.tell.away(this.wasAway);
    }
  }
}
