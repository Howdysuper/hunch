/**
 * scene/heartbeat.ts
 * What it does: asks the browser for one frame after another, until there is nothing to draw.
 * Why it exists: a still bench should not use any battery.
 */
export class Heartbeat {
  private loop = 0;
  private last = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    /** Given the milliseconds since the last frame. Returns true if it wants another one. */
    private readonly beat: (passed: number) => boolean,
  ) {}

  /** Start, unless it is already running. */
  start(): void {
    if (this.loop) return;
    this.last = performance.now();
    this.canvas.dataset.resting = 'false';
    this.loop = requestAnimationFrame(this.tick);
  }

  stop(): void {
    cancelAnimationFrame(this.loop);
  }

  private readonly tick = (now: number): void => {
    const passed = Math.max(0, now - this.last);
    this.last = now;
    const more = this.beat(passed);
    this.canvas.dataset.resting = String(!more);
    this.loop = more ? requestAnimationFrame(this.tick) : 0;
  };
}
