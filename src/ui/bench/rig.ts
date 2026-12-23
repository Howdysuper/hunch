/**
 * rig.ts
 * What it does: holds the camera, and moves it smoothly from one view to another.
 * Why it exists: you can turn the bench, lean in and lean back. The camera always knows its way
 * home, and home is the one view where every label sits exactly on its part.
 *
 * The camera is on the end of a stick. `x y z` is the point it looks at. `turn` and `tilt` say
 * where the stick points, and `away` is how long it is.
 */
import * as T from 'three';
import { Spring } from './spring';

export interface View {
  x: number;
  y: number;
  z: number;
  turn: number;
  tilt: number;
  away: number;
}
const KEYS = ['x', 'y', 'z', 'turn', 'tilt', 'away'] as const;

/** At home the camera looks down at this angle. */
export const TILT = T.MathUtils.degToRad(46);
/** A long lens, so that parts at the edge do not look stretched. In degrees. */
export const LENS = 13;

const LOWEST = 0.06;
const HIGHEST = Math.PI / 2 - 0.02;

export class Rig {
  readonly camera = new T.PerspectiveCamera(LENS, 1, 1, 400);
  home: View = { x: 0, y: 0, z: 0, turn: 0, tilt: TILT, away: 40 };
  private readonly springs: Record<keyof View, Spring>;

  constructor() {
    const make = (k: keyof View): Spring => new Spring(this.home[k], 0.9, () => undefined);
    this.springs = Object.fromEntries(KEYS.map((k) => [k, make(k)])) as Record<keyof View, Spring>;
  }

  get now(): View {
    return Object.fromEntries(KEYS.map((k) => [k, this.springs[k].x])) as unknown as View;
  }
  private get aim(): View {
    return Object.fromEntries(KEYS.map((k) => [k, this.springs[k].goal])) as unknown as View;
  }

  /** Fit a picture of `w` by `h` pixels, where one unit is `unit` pixels in the middle. */
  fit(w: number, h: number, unit: number): void {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const away = h / unit / 2 / Math.tan(T.MathUtils.degToRad(LENS / 2));
    this.home = { x: 0, y: 0, z: 0, turn: 0, tilt: TILT, away };
    this.go(this.home, 1);
    this.jump();
  }

  /** Move to a view. `seconds` is about how long it takes. */
  go(view: Partial<View>, seconds = 0.9): void {
    for (const k of KEYS) {
      const to = view[k];
      if (to === undefined) continue;
      this.springs[k].pace(seconds);
      this.springs[k].go(to);
    }
  }
  /** Turn back by the short way round, and not by three full turns. */
  goHome(seconds = 0.9): void {
    const whole = 2 * Math.PI * Math.round(this.springs.turn.x / (2 * Math.PI));
    this.go({ ...this.home, turn: whole }, seconds);
  }

  /** Drag by some pixels. Quick, so the bench feels like it is in your hand. */
  drag(dx: number, dy: number): void {
    const { turn, tilt } = this.aim;
    this.go({ turn: turn - dx * 0.0062, tilt: clamp(tilt + dy * 0.0052, LOWEST, HIGHEST) }, 0.16);
  }
  /** Let go while moving, and it glides to a stop. Speed is in pixels for each second. */
  fling(vx: number, vy: number): void {
    const { turn, tilt } = this.aim;
    const glide = 0.16;
    this.go(
      {
        turn: turn - vx * glide * 0.0062,
        tilt: clamp(tilt + vy * glide * 0.0024, LOWEST, HIGHEST),
      },
      0.7,
    );
  }
  /** Lean in (under 1) or back (over 1). */
  zoom(by: number, seconds = 0.25): void {
    this.go(
      { away: clamp(this.aim.away * by, this.home.away * 0.2, this.home.away * 2.2) },
      seconds,
    );
  }

  jump(): void {
    for (const k of KEYS) this.springs[k].jump();
    this.place();
  }
  /** Move forward in time. True while the camera is still moving. */
  step(seconds: number): boolean {
    let busy = false;
    for (const k of KEYS) if (this.springs[k].step(seconds)) busy = true;
    if (busy) this.place();
    return busy;
  }

  /** Is the camera at home, or on its way there? */
  get isHome(): boolean {
    const { x, y, z, tilt, away, turn } = this.aim;
    const h = this.home;
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.002;
    return (
      near(x, h.x) &&
      near(y, h.y) &&
      near(z, h.z) &&
      near(tilt, h.tilt) &&
      near(away, h.away) &&
      near(Math.sin(turn / 2), 0)
    );
  }

  private place(): void {
    const { x, y, z, turn, tilt, away } = this.now;
    const flat = Math.cos(tilt) * away;
    this.camera.position.set(
      x + Math.sin(turn) * flat,
      y + Math.sin(tilt) * away,
      z + Math.cos(turn) * flat,
    );
    this.camera.near = Math.max(0.5, away * 0.1);
    this.camera.far = away + 90;
    this.camera.lookAt(x, y, z);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
}

const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
