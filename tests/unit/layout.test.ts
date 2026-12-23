/** layout.test.ts: the diagram never overlaps itself or runs off the screen. */
import { describe, expect, it } from 'vitest';
import { playable, READY_CASES } from '../../src/cases';
import { randomFrom } from '../../src/game/rng';
import { layOut, type Layout } from '../../src/ui/board/layout';

function expectTidy(l: Layout, label: string): void {
  const bottom = l.box.tagTop + l.box.tagH;
  for (const a of l.spots) {
    expect(a.x, label).toBeGreaterThanOrEqual(0);
    expect(a.x + l.box.w, label).toBeLessThanOrEqual(l.width);
    expect(a.probe.x, label).toBeGreaterThanOrEqual(0);
    expect(a.probe.x, label).toBeLessThanOrEqual(l.width);
    expect(a.y + bottom, label).toBeLessThanOrEqual(l.height);
    for (const b of l.spots) {
      if (a.i >= b.i) continue;
      const apart = Math.abs(a.x - b.x) >= l.box.w || Math.abs(a.y - b.y) >= bottom;
      expect(apart, `${label}: ${a.i} and ${b.i}`).toBe(true);
    }
  }
}

describe('layOut', () => {
  it.each(READY_CASES)('$id fits every screen width', (r) => {
    const c = playable(r);
    const dead = c.parts.findIndex((p) => p.name === r.drawing.deadPart);
    for (const width of [288, 358, 640, 900, 1300]) {
      const l = layOut(c.parts, dead, width);
      expectTidy(l, `${r.id} at ${width}`);
      expect(l.wires).toHaveLength(c.parts.filter((p) => p.fedBy !== null).length);
    }
  });

  it('handles 300 random drawings, including several sources', () => {
    const rnd = randomFrom(3);
    for (let k = 0; k < 300; k++) {
      const n = 3 + Math.floor(rnd() * 10);
      const parts = Array.from({ length: n }, (_, i) => ({
        fedBy: i === 0 || rnd() < 0.1 ? null : Math.floor(rnd() * i),
      }));
      expectTidy(layOut(parts, n - 1, 288 + Math.floor(rnd() * 1000)), `random ${k}`);
    }
  });

  it('evens out folded rows', () => {
    const robot = READY_CASES.find((r) => r.id === 'robot');
    if (!robot) throw new Error('robot');
    const l = layOut(playable(robot).parts, 6, 1300);
    expect(l.spots.filter((s) => !s.flipped)).toHaveLength(4);
    expect(l.spots.filter((s) => s.flipped)).toHaveLength(3);
  });
});
