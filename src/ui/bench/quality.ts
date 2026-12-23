/**
 * quality.ts
 * What it does: decides how much 3D this computer can draw: full, light, or none.
 * Why it exists: a slow computer should never feel slow. It draws ten test frames before anyone
 * sees the bench, and picks. The flat diagram is always there underneath.
 */
export type Quality = 'full' | 'light' | 'flat';

/** What the player asked for. "auto" lets the test decide. */
export type Wish = 'auto' | 'bench' | 'flat';

/** Milliseconds for one frame. Smooth motion needs about 16. */
const TOO_SLOW_FOR_FULL = 20;
const TOO_SLOW_FOR_LIGHT = 35;
const TEST_FRAMES = 10;

/** The middle time of ten frames. One slow frame, such as the first, does not decide. */
async function typical(draw: () => number): Promise<number> {
  const times: number[] = [];
  for (let k = 0; k < TEST_FRAMES; k++) {
    times.push(draw());
    // Two clearly slow frames in a row are enough. Do not make a slow computer wait.
    if (k >= 2 && Math.min(...times.slice(1)) > 2 * TOO_SLOW_FOR_LIGHT) break;
    await new Promise((next) => setTimeout(next)); // let the page breathe between frames
  }
  return times.sort((a, b) => a - b)[Math.floor(times.length / 2)] ?? Infinity;
}

/** `draw` draws one frame at a quality and returns how many milliseconds it took. */
export async function pickQuality(
  draw: (q: 'full' | 'light') => number,
  wish: Wish,
): Promise<{ quality: Quality; ms: number }> {
  const full = await typical(() => draw('full'));
  if (full <= TOO_SLOW_FOR_FULL) return { quality: 'full', ms: full };
  const light = await typical(() => draw('light'));
  // Someone who pressed "3D view" gets it, even if it is not smooth.
  if (light <= TOO_SLOW_FOR_LIGHT || wish === 'bench') return { quality: 'light', ms: light };
  return { quality: 'flat', ms: light };
}
