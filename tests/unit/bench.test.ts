/** bench.test.ts: parts settle without bouncing, and slow computers get less 3D. */
import { describe, expect, it } from 'vitest';
import { LOOKS } from '../../src/builder/lookFor';
import { makePart } from '../../src/ui/bench/kit';
import { pickQuality } from '../../src/ui/bench/quality';
import { Spring } from '../../src/ui/bench/spring';
import { existsSync } from 'node:fs';

describe('Spring', () => {
  /** Run it at a frame rate, and collect every value. */
  const run = (fps: number): number[] => {
    const seen: number[] = [];
    const s = new Spring(1, 0.5, (x) => seen.push(x));
    s.go(0);
    for (let k = 0; k < 3 * fps; k++) s.step(1 / fps);
    return seen;
  };

  it.each([30, 60, 144])('arrives and never goes past, at %i frames a second', (fps) => {
    const seen = run(fps);
    expect(seen.at(-1)).toBe(0);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(-0.01);
  });

  it('survives a clock that jumps back or skips ahead', () => {
    const s = new Spring(1, 0.5, () => undefined);
    s.go(0);
    s.step(-5);
    expect(s.x).toBe(1);
    s.step(1000);
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThanOrEqual(1);
  });

  it('can change its mind halfway', () => {
    const s = new Spring(1, 0.5, () => undefined);
    s.go(0);
    for (let k = 0; k < 5; k++) s.step(1 / 60);
    s.go(1);
    for (let k = 0; k < 200; k++) s.step(1 / 60);
    expect(s.x).toBe(1);
    expect(s.step(1 / 60)).toBe(false); // at rest, so nothing is drawn
  });
});

describe('pickQuality', () => {
  const computer = (full: number, light: number) => (q: 'full' | 'light') =>
    q === 'full' ? full : light;

  it('gives a fast computer everything', async () => {
    expect((await pickQuality(computer(8, 4), 'auto')).quality).toBe('full');
  });
  it('drops shadows on a slower one', async () => {
    expect((await pickQuality(computer(30, 12), 'auto')).quality).toBe('light');
  });
  it('stays flat on a very slow one, unless the person asks for 3D', async () => {
    expect((await pickQuality(computer(300, 90), 'auto')).quality).toBe('flat');
    expect((await pickQuality(computer(300, 90), 'bench')).quality).toBe('light');
  });
});

describe('the kit', () => {
  it.each(LOOKS)('%s is a real shape, with a picture for the flat view', (look) => {
    let pieces = 0;
    makePart(look).traverse((o) => (pieces += Number(o.type === 'Mesh')));
    expect(pieces).toBeGreaterThan(1);
    expect(existsSync(`public/pictures/${look}.webp`)).toBe(true);
  });
});
