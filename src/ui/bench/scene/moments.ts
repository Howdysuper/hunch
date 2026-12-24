/**
 * scene/moments.ts
 * What it does: holds everything on the bench that can move, and says how it answers what the
 * player knows (know), points at (aim and point) and checks (touch).
 * Why it exists: React decides what is true. This is the one place that turns it into movement.
 */
import type * as T from 'three';
import type { Moment } from '../../../game/round';
import type { Layout } from '../../board/layout';
import type { Cord, Probe } from '../cords';
import type { Rig } from '../rig';
import type { Act } from '../shapes';
import { Spring } from '../spring';
import { COLORS } from '../tray';
import { ground } from './camera';
import type { Item } from './items';
import type { TestRing } from './parts';
import { FLOWS_FOR, RUNS_FOR, TIMING } from './timing';
import type { Frame, MakeSpring } from './types';

/** How far a suspect dips when the check you point at covers it. 1 is floating, 0 is home. */
const DIP = 0.5;
/** Seconds for the current to fade in or out. */
const CURRENT_SECONDS = 0.22;
/** A test ring that has not been read yet is off white. */
const UNREAD = 0xdfe8ea;
/** Seconds before a repaired machine starts, so the last part can land first. */
const START_DELAY = 0.75;
/** When coming apart, each step further from the start waits a little longer. In seconds. */
const APART = { first: 0.15, next: 0.06 };
/** Heights of the probe in units: parked out of sight, on the way in, and where it lands. */
const PROBE = { parked: 12, far: 11, comingIn: 5, onPart: 0.9, onWire: 0.36, above: 1.3 };

export class Moments {
  private springs: Spring[] = [];
  items: Item[] = [];
  cords: Cord[] = [];
  lamps: TestRing[] = [];
  private acts: Act[] = [];
  probe!: Probe;
  /** 0 is broken, and 1 is running. */
  alive!: Spring;
  /** 1 while you point at a check. */
  flowing!: Spring;
  onAlive: (on: number) => void = () => undefined;
  /** The parts that the pointed check covers, one bit for each. */
  private aimed = 0;
  /** Seconds since the current started to run. */
  private flowed = 0;
  private runTime = 0;

  readonly spring: MakeSpring = (x, seconds, apply) => {
    const s = new Spring(x, seconds, apply);
    this.springs.push(s);
    return s;
  };

  /** Forget the old machine. */
  clear(): void {
    this.cords.forEach((c) => c.dispose());
    [this.springs, this.items, this.cords, this.lamps, this.acts] = [[], [], [], [], []];
    this.onAlive = () => undefined;
  }

  /** The two springs that every machine has. */
  begin(): void {
    this.alive = this.spring(0, TIMING.alive, (a) => this.onAlive(a));
    this.flowing = this.spring(0, CURRENT_SECONDS, () => undefined);
  }

  /** Find the notes that shapes left about what to do when the machine works. */
  listen(world: T.Object3D): void {
    world.traverse((o) => {
      const { act } = o.userData as { act?: Act };
      if (act) this.acts.push(act);
    });
    this.acts.forEach((act) => act(0, 0));
  }

  /** Move the parts to match what is known. `from` is how far along the check was made. */
  know(now: Moment, first: boolean, tested: boolean, from: number): void {
    this.items.forEach((item, i) => {
      const state = now.parts[i] ?? 'aside';
      const isNew = state === 'replaced' || state === 'fixed';
      const swapped = isNew && item.state !== state && !first;
      // Parts near the check move first, so the news seems to spread from it.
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
      ring.color.set(reading ? color : UNREAD);
      ring.emissive.set(reading ? color : 0);
      ring.emissiveIntensity = reading ? 1.6 : 0;
    }
    this.alive.go(now.fixed ? 1 : 0, now.fixed && !first ? START_DELAY : 0);
    this.runTime = 0;
  }

  /** The first time you see a machine, it comes apart in front of you. */
  comeApart(): void {
    this.items.forEach((item) => {
      const { goal } = item.lift;
      item.lift.go(0);
      item.lift.jump();
      item.lift.go(goal, APART.first + item.depth * APART.next);
    });
  }

  /** Point at a check: current runs to it, and the suspects it covers dip toward home. */
  aim(mask: number, now: Moment): void {
    if (mask) this.aimed = mask;
    this.flowing.go(mask ? 1 : 0);
    this.flowed = 0;
    this.items.forEach((item, i) => {
      if (now.parts[i] === 'suspect' && !now.fixed) item.lift.go((mask >> i) & 1 ? DIP : 1);
    });
  }

  /** Point at a part: it turns a little, to show itself. Null points at nothing. */
  point(part: number | null): void {
    this.items.forEach((item, i) => item.hover.go(i === part ? 1 : 0));
  }

  /** Bring the probe down on the wire that leaves part i. */
  touch(plan: Layout, i: number, frame: Frame, rig: Rig): void {
    const s = plan.spots[i];
    if (!s) return;
    const { left, top } = frame;
    const p = ground(rig, frame, s.probe.x + left, s.probe.y + top);
    // Near the right edge it leans in from the right, so it does not cover the diagram.
    this.probe.lean(p.x > ground(rig, frame, left + plan.width, 0).x * 0.7 ? 1 : -1);
    const onPart = s.probe === s.stand;
    this.probe.x.go(p.x);
    this.probe.z.go(p.z);
    if (this.probe.y.x > PROBE.far) {
      this.probe.x.jump();
      this.probe.z.jump();
      this.probe.y.go(PROBE.comingIn);
      this.probe.y.jump();
    }
    const wired = this.items.length && this.cords.length;
    this.probe.y.go(onPart ? PROBE.onPart : wired ? PROBE.onWire : PROBE.above);
  }

  park(): void {
    this.probe.y.go(PROBE.parked);
  }

  /** Move every spring forward. True while any of them is still moving. */
  step(seconds: number): boolean {
    let busy = false;
    for (const s of this.springs) if (s.step(seconds)) busy = true;
    return busy;
  }

  /** The current runs for a few seconds, then stands still, so that the bench can rest. */
  flow(dt: number, still: boolean): boolean {
    this.flowed += dt;
    const running = this.flowing.goal > 0 && !still && this.flowed < FLOWS_FOR;
    this.current(dt * Math.min(1, Math.max(0, FLOWS_FOR - this.flowed)), still);
    return running;
  }

  /** Let a repaired machine run. True if it moved. */
  run(dt: number, still: boolean): boolean {
    const on = this.alive.x;
    if (!(on > 0 && !still && this.runTime < RUNS_FOR)) return false;
    const left = RUNS_FOR - this.runTime;
    this.runTime += dt * Math.min(1, left / 2 + 0.02); // slow down gently at the end
    this.acts.forEach((act) => act(this.runTime, on));
    return true;
  }

  /** Every spring goes straight to where it wants to be. */
  jump(): void {
    this.springs.forEach((s) => s.jump());
  }

  /** Show a running machine as it looks partway through its run, without the movement. */
  settle(still: boolean): void {
    if (this.alive.x > 0) this.runTime = RUNS_FOR * 0.6;
    this.acts.forEach((act) => act(this.runTime, this.alive.x));
    this.current(0, still);
  }

  /** How much glows, from 0 to 1. */
  get shine(): number {
    return Math.max(this.alive.x, this.flowing.x * 0.6);
  }

  private current(dt: number, still: boolean): void {
    const on = this.alive.x;
    for (const cord of this.cords) {
      const aimed = (this.aimed >> cord.from) & 1 ? this.flowing.x : 0;
      cord.flow(Math.max(on * 0.8, aimed), on, still ? 0 : dt * (1.1 + on));
    }
  }
}
