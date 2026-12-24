/**
 * cases.test.ts: every ready case and lesson is sound. Run `npm run cases` to see the table.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildCase } from '../../src/builder/buildCase';
import { parseDrawing } from '../../src/builder/parse';
import { findProblems, lookAlikes } from '../../src/builder/validate';
import { playable, READY_CASES } from '../../src/cases';
import { LESSONS } from '../../src/cases/lessons';
import { headroom, inOrderMinutes } from '../../src/engine/compare';
import { gradeMove, step } from '../../src/engine/grade';
import { count, makeSolver } from '../../src/engine/solver';
import { moveName } from '../../src/game/explain';

/** Which kinds of fault in the repair data belong to each part of the vacuum. */
const FAULTS: Record<string, string[]> = {
  Cord: ['Cable/cord'],
  Switch: ['Button/switch'],
  'Circuit board': ['Internal damage'],
  Motor: ['Motor'],
  Filter: ['Filter'],
  'Dust bag': ['Dustbag/canister'],
  Hose: ['Hose/tube/pipe', 'Blockage'],
  'Brush head': ['Brush'],
};
const REPAIRS_PER_MARK = 50;

describe('the vacuum case', () => {
  const repairs = new Map(
    readFileSync('data/vacuum-repairs.csv', 'utf8')
      .trim()
      .split('\n')
      .slice(1)
      .map((row): [string, number] => {
        const [fault = '', n] = row.trim().split(',');
        return [fault, Number(n)];
      }),
  );
  const seen = (part: string): number =>
    (FAULTS[part] ?? []).reduce((sum, f) => sum + (repairs.get(f) ?? 0), 0);

  it('gets every mark from the repair data', () => {
    const vacuum = READY_CASES.find((r) => r.id === 'vacuum')?.drawing;
    expect(vacuum?.parts.map((p) => [p.name, p.howOften])).toEqual(
      Object.keys(FAULTS).map((p) => [p, Math.max(1, Math.round(seen(p) / REPAIRS_PER_MARK))]),
    );
  });

  it('counts the 2,080 repairs that the app says it does', () => {
    expect([...repairs.values()].reduce((a, b) => a + b, 0)).toBe(3165);
    expect(Object.keys(FAULTS).reduce((sum, p) => sum + seen(p), 0)).toBe(2080);
  });
});

describe('ready cases', () => {
  it.each(READY_CASES)('$id is valid, survives sharing, and is worth playing', (r) => {
    expect(findProblems(r.drawing)).toEqual([]);
    expect(parseDrawing(JSON.parse(JSON.stringify(r.drawing)))).toEqual({
      ok: true,
      value: r.drawing,
    });
    const c = playable(r);
    expect(lookAlikes(c)).toEqual([]);
    expect(c.source).toBeTruthy();
    // Under 10%, checking in order is nearly perfect and the case teaches little.
    expect(headroom(c)).toBeGreaterThanOrEqual(0.1);
  });

  it('prints the case table', () => {
    const rows = READY_CASES.map((r) => {
      const c = playable(r);
      const s = makeSolver(c);
      return {
        case: r.id,
        parts: c.parts.length,
        suspects: count(c.start),
        perfect: s.V(c.start).toFixed(2),
        inOrder: inOrderMinutes(c).toFixed(2),
        saved: `${Math.round(headroom(c) * 100)}%`,
        bestFirst: moveName(c, s.best(c.start)),
      };
    });
    // eslint-disable-next-line no-console -- printing the table is the point of this test
    console.table(rows);
    expect(rows).toHaveLength(9);
  });

  it('teaches what it says it teaches', () => {
    const best = (id: string): string => {
      const r = READY_CASES.find((x) => x.id === id);
      if (!r) throw new Error(id);
      const c = playable(r);
      return moveName(c, makeSolver(c).best(c.start));
    };
    expect(best('lights')).toContain('bulb 4');
    expect(best('coffee')).toContain('clock light');
    expect(best('laptop')).toContain('phone');
    expect(best('printer')).toBe('Wash the plate');
  });
});

describe('lessons', () => {
  it.each(LESSONS)('$id punishes the habit it is about', (l) => {
    expect(findProblems(l.drawing)).toEqual([]);
    const c = buildCase(l.drawing);
    const s = makeSolver(c);
    const fault = c.parts.findIndex((p) => p.name === l.fault);
    const opening = l.opening.map((name) => c.tests.findIndex((t) => c.parts[t.at]?.name === name));
    const S = opening.reduce((x, i) => step(c, x, { kind: 'test', i }, fault), c.start);
    expect(count(S)).toBeGreaterThan(1);
    const all = [
      ...c.tests.map((_, i) => ({ kind: 'test' as const, i })),
      ...c.parts.map((_, i) => ({ kind: 'swap' as const, i })),
    ];
    expect(all.map((a) => gradeMove(c, s, S, a).tag)).toContain(l.habit);
  });
});
