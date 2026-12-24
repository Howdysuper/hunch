/**
 * quality.ts
 * What it does: finds out if this device can draw the bench, before anyone sees it.
 * Why it exists: almost every computer gets everything. While things move, scene/pace.ts draws fewer
 * pixels on a slow one, and at rest every computer gets the same long photo. Only a computer
 * with no graphics chip drops to "light", and the flat diagram is always there underneath.
 */
export type Quality = 'full' | 'light' | 'flat';

/** What the player asked for. "auto" lets the test decide. */
export type Wish = 'auto' | 'bench' | 'flat';

/** Milliseconds for one frame at full size. Drawing fewer pixels makes up for the rest. */
const TOO_SLOW_FOR_FULL = 45;
const TOO_SLOW_FOR_LIGHT = 40;
const TEST_FRAMES = 6;

type Time = number | Promise<number>;

/** Asks the browser if there is a real graphics chip, or if the processor has to pretend. */
export function hasChip(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  gl?.getExtension('WEBGL_lose_context')?.loseContext(); // give it back right away
  return gl !== null;
}

/** The middle time of a few frames. One slow frame, such as the first, does not decide. */
async function typical(draw: () => Time): Promise<number> {
  const times: number[] = [];
  for (let k = 0; k < TEST_FRAMES; k++) {
    times.push(await draw());
    // Two clearly slow frames in a row are enough. Do not make a slow computer wait.
    if (k >= 2 && Math.min(...times.slice(1)) > 2 * TOO_SLOW_FOR_FULL) break;
    await new Promise((next) => setTimeout(next)); // let the page breathe between frames
  }
  return times.sort((a, b) => a - b)[Math.floor(times.length / 2)] ?? Infinity;
}

/** `draw` draws one frame at a quality and returns how many milliseconds it took. */
export async function pickQuality(
  draw: (q: 'full' | 'light') => Time,
  wish: Wish,
  chip = true,
): Promise<{ quality: Quality; ms: number }> {
  // Without a chip even the test would freeze the page. Do not try, unless someone asks for 3D.
  if (!chip) return { quality: wish === 'bench' ? 'light' : 'flat', ms: Infinity };
  const full = await typical(() => draw('full'));
  if (full <= TOO_SLOW_FOR_FULL) return { quality: 'full', ms: full };
  const light = await typical(() => draw('light'));
  // Someone who pressed "3D view" gets it, even if it is not smooth.
  if (light <= TOO_SLOW_FOR_LIGHT || wish === 'bench') return { quality: 'light', ms: light };
  return { quality: 'flat', ms: light };
}
