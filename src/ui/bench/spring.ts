/**
 * spring.ts
 * What it does: moves one number smoothly to a new value, and never past it.
 * Why it exists: parts on the bench are heavy. They slide home and stop. They do not bounce.
 *
 * Think of a door with a closer. It is pulled toward shut, and the faster it moves, the harder
 * the closer pushes back. With exactly this much push-back, it shuts as fast as it can without
 * swinging through.
 */

/** Longest step we trust, in seconds. After a pause, one giant step would throw parts around. */
const LONGEST_STEP = 1 / 30;

export class Spring {
  /** How fast x is changing. */
  private v = 0;
  private to: number;
  private wait = 0;
  private w: number;

  /** `seconds` is about how long a move takes. `apply` is called with every new value. */
  constructor(
    public x: number,
    seconds: number,
    private readonly apply: (x: number) => void,
  ) {
    this.to = x;
    this.w = (2 * Math.PI) / seconds;
    apply(x);
  }

  /** Where it is heading. */
  get goal(): number {
    return this.to;
  }

  /** Make the next moves quicker or slower. It keeps the speed it already has. */
  pace(seconds: number): void {
    this.w = (2 * Math.PI) / seconds;
  }

  /** Aim for a new value, after an optional wait. It can change its mind at any time. */
  go(to: number, wait = 0): void {
    if (to === this.to) return;
    this.to = to;
    this.wait = wait;
  }

  /** Skip the movement. Used for "reduce motion". */
  jump(): void {
    this.x = this.to;
    this.v = this.wait = 0;
    this.apply(this.x);
  }

  /** Move forward in time. Returns true while there is still somewhere to go. */
  step(seconds: number): boolean {
    if (this.x === this.to && this.v === 0) return false;
    // A browser's clock can seem to run backward on the first frame, so never go below zero.
    const dt = Math.min(LONGEST_STEP, 0.6 / this.w, Math.max(0, seconds));
    if (this.wait > 0) {
      this.wait -= dt;
      return true;
    }
    const pull = this.w * this.w * (this.to - this.x) - 2 * this.w * this.v;
    this.v += pull * dt;
    this.x += this.v * dt;
    if (Math.abs(this.to - this.x) < 0.001 && Math.abs(this.v) < 0.01) this.jump();
    else this.apply(this.x);
    return true;
  }
}
