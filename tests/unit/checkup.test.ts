/** checkup.test.ts: the two halves are equally hard, and each machine really is about its rule. */
import { describe, expect, it } from 'vitest';
import { drawingOf, PAIRS, question } from '../../src/cases/checkup';
import { fromFile, toFile } from '../../src/builder/share';
import { findProblems } from '../../src/builder/validate';
import { checkupsCsv } from '../../src/data/csv';
import { step } from '../../src/engine/grade';
import { makeSolver } from '../../src/engine/solver';
import { gradePick, groupOf, halfOf, type Checkup } from '../../src/game/checkup';

/** Every move on one machine, and what it costs, from where the learner starts. */
function movesOf(pair: (typeof PAIRS)[number], form: 0 | 1) {
  const { c, opening, fault } = question(pair, form);
  const S = opening.reduce((s, a) => step(c, s, a, fault), c.start);
  const solver = makeSolver(c);
  const all = [
    ...c.tests.map((_, i) => ({ kind: 'test' as const, i })),
    ...c.parts.map((_, i) => ({ kind: 'swap' as const, i })),
  ];
  return { c, S, solver, all, best: solver.best(S) };
}

describe('the checkup machines', () => {
  it('cost exactly the same in both forms, move by move', () => {
    for (const pair of PAIRS) {
      const [a, b] = [movesOf(pair, 0), movesOf(pair, 1)];
      expect(b.S).toBe(a.S);
      expect(b.best).toEqual(a.best);
      expect(b.all.map((m) => b.solver.Q(b.S, m))).toEqual(a.all.map((m) => a.solver.Q(a.S, m)));
    }
  });

  it('are valid drawings with all their own words', () => {
    const titles = new Set<string>();
    for (const pair of PAIRS)
      for (const form of [0, 1] as const) {
        const { c } = question(pair, form);
        titles.add(c.title);
        const drawing = drawingOf(pair, form);
        expect(findProblems(drawing)).toEqual([]);
        expect(fromFile(toFile(drawing))).toEqual({ ok: true, value: drawing });
        for (const t of c.tests) expect(t.name).not.toContain('Does it work as far as');
      }
    expect(titles.size).toBe(PAIRS.length * 2);
  });

  it('have one clear best first move, and it is the one the rule is about', () => {
    const answers = PAIRS.map((pair) => {
      const { c, S, solver, all, best } = movesOf(pair, 0);
      const others = all.filter((m) => m.kind !== best.kind || m.i !== best.i);
      const second = Math.min(...others.map((m) => solver.Q(S, m)));
      expect(second - solver.V(S), pair.id).toBeGreaterThan(0.4);
      return [pair.id, best.kind, best.kind === 'test' ? c.tests[best.i]?.at : best.i];
    });
    expect(answers).toEqual([
      ['cheap-fix', 'swap', 0],
      ['half', 'test', 1],
      ['clue', 'test', 2],
      ['fast-uneven', 'test', 3],
      ['known', 'test', 3],
      ['costly', 'test', 1],
    ]);
  });
});

describe('the results', () => {
  const bestPick = (id: string) => {
    const pair = PAIRS.find((p) => p.id === id);
    if (!pair) throw new Error(id);
    return gradePick(id, 0, movesOf(pair, 0).best);
  };
  const perfect = PAIRS.map((p) => bestPick(p.id));
  const weak = PAIRS.map((p) => gradePick(p.id, 0, { kind: 'swap', i: p.dead }));
  const person = (player: number, before = weak, after = perfect): Checkup => {
    return { id: `c${player}`, player, at: 0, first: 0, before, after, practiced: 3 };
  };

  it('give the best move no extra minutes, and a weak one some', () => {
    expect(halfOf(perfect)).toEqual({ best: 6, extra: 0 });
    expect(halfOf(weak).best).toBe(0);
    expect(halfOf(weak).extra).toBeGreaterThan(1);
  });

  it('average only the people who finished both halves', () => {
    expect(groupOf([person(1, weak, [])])).toBeNull();
    const group = groupOf([person(1), person(2, perfect), person(3, weak, [])]);
    expect(group?.people).toBe(2);
    expect(group?.before.best).toBe(3);
    expect(group?.after.best).toBe(6);
  });

  it('save as one line for each player and machine', () => {
    const lines = checkupsCsv([person(1), person(2, weak, [])])
      .trim()
      .split('\r\n');
    expect(lines).toHaveLength(1 + PAIRS.length);
    expect(lines[1]).toMatch(/^1,A,3,cheap-fix,0,[\d.]+,1,0$/);
  });
});
