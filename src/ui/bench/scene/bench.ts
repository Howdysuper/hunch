/**
 * scene/bench.ts
 * What it does: the class that ties the bench together. It builds a machine, lets you look
 * around, and runs the loop that draws.
 * Why it exists: the rest of the app talks to one object, and the other files each do one job.
 */
import * as T from 'three';
import type { Moment } from '../../../game/round';
import type { Layout } from '../../board/layout';
import { unitFor } from '../../board/pictures';
import { Rig, type View } from '../rig';
import { Daylight } from '../room';
import { framed, isExactlyHome, labelMoves, partAt } from './camera';
import { Heartbeat } from './heartbeat';
import { layMachine } from './layMachine';
import { develop } from './longPhoto';
import { Moments } from './moments';
import { Painter, reshade } from './painter';
import type { Anchor, Drawn, Frame, Told } from './types';

/** An eighth of a turn for each press of a button, and how long it takes in seconds. */
const TURN = Math.PI / 4;
const TURN_SECONDS = 0.8;
/** Seconds for the camera to look up at a repaired machine, and to come back home. */
const CELEBRATE_SECONDS = 2.4;
const HOME_SECONDS = 1.1;
/** The longest time step, in seconds, so that nothing jumps after a pause. */
const LONGEST_STEP = 0.05;
/** Each frame is moved forward in this many small steps, so the springs stay smooth. */
const STEPS = 4;

/** Clears the graphics chip's memory of a shape, unless it is a paint that all parts share. */
const scrap = (o: T.Object3D): void => {
  if (o instanceof T.Mesh) (o.geometry as T.BufferGeometry).dispose();
};

export class Bench {
  private readonly painter: Painter;
  private readonly scene = new T.Scene();
  private readonly rig = new Rig();
  private readonly day: Daylight;
  private readonly moments = new Moments();
  private world = new T.Group();
  /** Everything that never moves. At the end it is joined into as few pieces as possible. */
  private fixed = new T.Group();
  /** The whole machine at the back. Out of sight at home, so it is only drawn when you look. */
  private hero: T.Object3D | null = null;
  /** Lights whose shadows only need drawing again when something moved. */
  private shades: T.LightShadow[] = [];
  private plan!: Layout;
  private frameSize: Frame = { w: 1, h: 1, left: 0, top: 0 };
  private anchors: Anchor[] = [];
  private reward: Partial<View> = {};
  private wasAway = false;
  /** The camera is home, and has stopped. */
  private exact = true;

  private readonly heartbeat: Heartbeat;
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
    this.painter = new Painter(canvas, this.scene);
    this.day = new Daylight(this.scene);
    this.scene.add(this.world);
    this.heartbeat = new Heartbeat(canvas, (passed) => this.render(passed));
  }

  /** Full quality has soft shadows, glow and long photos. Light quality has none of them. */
  setQuality(q: 'full' | 'light'): void {
    if (q !== this.painter.quality) {
      this.painter.use(q, this.frameSize);
      this.warmUp();
    }
    this.shown = true;
    this.wake();
  }

  private warmUp(): void {
    this.painter.warmUp(this.scene, this.rig.camera, this.day);
  }

  /** Lay out a machine. */
  build(m: Drawn, plan: Layout, frame: Frame): void {
    this.clear();
    this.plan = plan;
    this.frameSize = frame;
    this.rig.fit(frame.w, frame.h, unitFor(plan, m.flashlight));
    this.painter.fitCanvas(frame);
    const { rig, day, moments, fixed, world, shades } = this;
    const laid = layMachine({ m, plan, frame, rig, day, moments, fixed, world, shades });
    [this.anchors, this.reward, this.hero] = [laid.anchors, laid.reward, laid.hero];
    if (this.painter.quality) this.warmUp();
    this.tell.follow(null);
    this.wake();
  }

  /** Show what the player knows now. The first time, go straight to how things are. */
  know(now: Moment, first: boolean, celebrate: boolean, intro = false): void {
    const tested = !first && now.last?.kind === 'test' ? this.plan.spots[now.lastAt ?? -1] : null;
    if (tested) this.moments.touch(this.plan, tested.i, this.frameSize, this.rig);
    else this.moments.park();
    const from = this.plan.spots[now.lastAt ?? 0]?.depth ?? 0;
    this.moments.know(now, first, Boolean(tested), from);
    if (now.fixed && celebrate) {
      this.rig.go(framed(this.frameSize, this.reward), CELEBRATE_SECONDS);
    } else if (!first && !this.rig.isHome) this.rig.goHome(HOME_SECONDS);
    if (first || this.still) this.finish();
    if (intro && !this.still && !now.last) this.moments.comeApart();
    this.wake();
  }

  aim(mask: number, now: Moment): void {
    this.moments.aim(mask, now);
    if (this.still) this.finish();
    this.wake();
  }

  point(part: number | null): void {
    this.moments.point(part);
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
  /** One press of a button. */
  turn(side: 1 | -1): void {
    const { turn } = this.rig.now;
    this.rig.go({ turn: turn + side * TURN }, TURN_SECONDS);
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
    return partAt(this.rig, this.frameSize, this.anchors, px, py);
  }

  /**
   * Draw one frame and wait for it to finish. Returns milliseconds. The first time, the graphics
   * chip has to get its programs ready. That can take a second, so it happens in the background
   * and the page never freezes.
   */
  async time(q: 'full' | 'light'): Promise<number> {
    if (q !== this.painter.quality) {
      this.painter.use(q, this.frameSize);
      this.compiling = this.painter.warmUpLater(this.scene, this.rig.camera, this.day);
      await this.compiling;
    }
    if (this.gone) return Infinity;
    const start = performance.now();
    this.draw();
    this.painter.waitForChip();
    return performance.now() - start;
  }

  dispose(): void {
    this.gone = true;
    this.shown = false;
    this.heartbeat.stop();
    // Programs may still be getting ready. Wait, or they would look for things that are gone.
    void this.compiling.finally(() => {
      this.clear();
      this.day.dispose();
      this.painter.dispose(this.scene);
    });
  }

  // ---------- helpers ----------

  private clear(): void {
    this.world.traverse(scrap);
    this.moments.clear();
    this.scene.remove(this.world);
    this.world = new T.Group();
    this.fixed = new T.Group();
    this.hero = null;
    this.shades = [this.day.sun.shadow];
    this.world.add(this.fixed);
    this.scene.add(this.world);
    this.day.dim(1);
  }

  // ---------- drawing ----------

  /** Skip every movement. Used for "reduce motion". */
  private finish(): void {
    this.moments.jump();
    this.rig.jump();
    this.moments.settle(this.still);
    reshade(this.shades);
    this.sayWhere();
  }

  /** Start the loop. It stops by itself when nothing moves, to save the battery. */
  private wake(): void {
    this.fresh = false;
    this.painter.restartPhoto(this.still);
    if (this.shown) this.heartbeat.start();
  }

  /** One frame. Returns true while another one is needed. */
  private readonly render = (passed: number): boolean => {
    const { painter } = this;
    const busy = this.move(Math.min(LONGEST_STEP, passed / 1000));
    if (busy || painter.photo.count === 0) {
      painter.pace.measure(passed, painter.quality, this.canvas);
    }
    let more = busy;
    // The long photo fades in over the last moving picture, so that one has to be right first.
    if (busy || !this.fresh) {
      this.draw();
      this.fresh = true;
      more ||= painter.quality === 'full';
    } else more = painter.quality === 'full' && this.develop();
    return more;
  };

  /** Move everything forward in time. Returns true while anything is still moving. */
  private move(dt: number): boolean {
    let [busy, shapes] = [false, false];
    let looked = false;
    for (let k = 0; k < STEPS; k++) {
      if (this.moments.step(dt / STEPS)) busy = shapes = true;
      if (this.rig.step(dt / STEPS)) looked = true;
    }
    if (looked) this.sayWhere();
    const running = this.moments.flow(dt, this.still);
    if (this.moments.run(dt, this.still)) busy = shapes = true;
    if (shapes) reshade(this.shades);
    const moving = busy || looked || (running && this.moments.cords.length > 0);
    this.painter.fadeOld(dt, looked, moving);
    return moving;
  }

  private develop(): boolean {
    const { painter, scene, rig, day, shades, canvas } = this;
    return develop({ painter, scene, rig, day, shades, canvas, shine: this.moments.shine });
  }

  private draw(): void {
    if (this.hero) this.hero.visible = !this.exact || this.moments.alive.x > 0;
    this.painter.draw(this.scene, this.rig.camera, this.moments.shine);
  }

  /** Tell the page where the labels should be now. */
  private sayWhere(): void {
    const { rig } = this;
    this.exact = isExactlyHome(rig);
    if (this.exact) this.tell.follow(null);
    else this.tell.follow(labelMoves(rig, this.frameSize, this.plan.spots, this.anchors));
    if (this.wasAway !== !rig.isHome) {
      this.wasAway = !rig.isHome;
      this.tell.away(this.wasAway);
    }
  }
}
