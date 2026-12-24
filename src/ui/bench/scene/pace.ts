/**
 * scene/pace.ts
 * What it does: decides how many pixels to draw while things are moving.
 * Why it exists: on a slow computer, smooth movement matters more than sharp edges.
 */

/** The share of the pixels to drop when it is slow, and the smallest share. */
const STEP = 0.15;
const LEAST = 0.6;
/** A gap longer than this, in milliseconds, is a hidden tab and not a slow computer. */
const PAUSE = 200;
/** No single frame counts as longer than this, in milliseconds. */
const LONGEST = 50;
/** How much each new frame moves the running average, from 0 to 1. */
const WEIGHT = 0.06;
/** Frames to watch before judging a change. */
const WATCH = 40;
/** Frames slower than this, in milliseconds, are too slow: under 50 pictures a second. */
const TOO_SLOW = 20;
/** Fewer pixels must make frames at least this much quicker, or they did not help. */
const HELPED = 0.94;

export class Pace {
  share = 1;
  /** Milliseconds for a frame, averaged. */
  private slow = 16;
  /** Frames since the last change, the pace before it, and whether we have stopped trying. */
  private since = 0;
  private slowBefore = 0;
  private settled = false;

  /**
   * On a slow computer, draw fewer pixels while things move. At rest, always draw them all. If
   * fewer pixels did not help, something else is slow, such as a battery saver that only allows
   * 30 pictures a second. Then go back, and stop trying.
   */
  measure(ms: number, quality: 'full' | 'light' | null, canvas: HTMLCanvasElement): void {
    if (quality !== 'full' || ms > PAUSE || this.settled) return;
    // one long pause does not count for much
    this.slow += (Math.min(ms, LONGEST) - this.slow) * WEIGHT;
    if (++this.since < WATCH) return;
    if (this.since === WATCH && this.slowBefore && this.slow > this.slowBefore * HELPED) {
      this.share = Math.min(1, this.share + STEP);
      this.settled = true;
    } else if (this.slow > TOO_SLOW && this.share > LEAST) {
      this.slowBefore = this.slow;
      this.share -= STEP;
      this.since = 0;
    }
    canvas.dataset.share = this.share.toFixed(2);
  }
}
