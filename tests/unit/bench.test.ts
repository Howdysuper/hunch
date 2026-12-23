/** bench.test.ts: parts settle without bouncing, and slow computers get less 3D. */
import { describe, expect, it } from 'vitest';
import { LOOKS } from '../../src/builder/lookFor';
import { makePart } from '../../src/ui/bench/kit';
import { READY_CASES } from '../../src/cases';
import { makeMachine } from '../../src/ui/bench/machines';
import { Rig } from '../../src/ui/bench/rig';
import type { Act } from '../../src/ui/bench/shapes';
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
  it('still gives a slower one everything, because it can draw fewer pixels', async () => {
    expect((await pickQuality(computer(40, 12), 'auto')).quality).toBe('full');
  });
  it('drops shadows on a slow one', async () => {
    expect((await pickQuality(computer(80, 30), 'auto')).quality).toBe('light');
  });
  it('stays flat on a very slow one, unless the person asks for 3D', async () => {
    expect((await pickQuality(computer(300, 90), 'auto')).quality).toBe('flat');
    expect((await pickQuality(computer(300, 90), 'bench')).quality).toBe('light');
  });
  it('does not even test a computer with no graphics chip', async () => {
    const never = (): number => {
      throw new Error('This would freeze the page');
    };
    expect((await pickQuality(never, 'auto', false)).quality).toBe('flat');
    expect((await pickQuality(never, 'bench', false)).quality).toBe('light');
  });
});

describe('the kit', () => {
  it.each(LOOKS)('%s is a real shape, with a picture for the flat view', (look) => {
    let pieces = 0;
    makePart(look).traverse((o) => (pieces += Number(o.type === 'Mesh')));
    expect(pieces).toBeGreaterThan(1);
    expect(existsSync(`public/pictures/${look}.webp`)).toBe(true);
    expect(existsSync(`public/pictures/${look}-tray.webp`)).toBe(true);
  });
  it.each(READY_CASES.map((r) => r.id))('%s has a cover, and a machine that runs', (id) => {
    expect(existsSync(`public/pictures/case-${id}.webp`)).toBe(true);
    if (id === 'flashlight') return; // it is built in flashlight.ts
    const acts: Act[] = [];
    makeMachine(id)?.traverse((o) => {
      const { act } = o.userData as { act?: Act };
      if (act) acts.push(act);
    });
    expect(acts.length).toBeGreaterThan(0);
    for (const time of [0, 1, 9]) acts.forEach((act) => act(time, time ? 1 : 0));
  });
});

describe('the camera', () => {
  const settle = (rig: Rig): void => {
    for (let k = 0; k < 600; k++) rig.step(1 / 60);
  };
  it('always finds its way home, by the short way', () => {
    const rig = new Rig();
    rig.fit(1300, 500, 50);
    const home = rig.camera.position.clone();
    rig.go({ turn: 9, tilt: 0.2, away: 20 });
    settle(rig);
    expect(rig.isHome).toBe(false);
    rig.goHome();
    settle(rig);
    expect(rig.isHome).toBe(true);
    expect(rig.camera.position.distanceTo(home)).toBeLessThan(0.05);
  });
  it('never goes under the bench, however far you drag', () => {
    const rig = new Rig();
    rig.fit(1300, 500, 50);
    for (let k = 0; k < 40; k++) rig.drag(0, -300);
    settle(rig);
    expect(rig.camera.position.y).toBeGreaterThan(0);
  });
});
