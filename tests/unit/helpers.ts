/** helpers.ts: random cases and a second, simpler solver to check the real one against. */
import type { Action, Case, Part, Test } from '../../src/engine/types';
import { has } from '../../src/engine/solver';
import { randomFrom } from '../../src/game/rng';

/** A random case with n parts, where any part can feed any later part. */
export function randomCase(seed: number, n: number): Case {
  const rnd = randomFrom(seed);
  const pick = (lo: number, hi: number): number => lo + Math.floor(rnd() * (hi - lo + 1));
  const parts: Part[] = Array.from({ length: n }, (_, i) => ({
    name: `Part ${i + 1}`,
    prior: pick(1, 6),
    swapMin: pick(2, 25),
    fedBy: i ? i - 1 : null,
  }));
  const tests: Test[] = Array.from({ length: pick(2, n + 1) }, (_, i) => ({
    name: `Check ${i + 1}`,
    min: pick(1, 6),
    failMask: pick(1, 2 ** n - 1),
    at: i % n,
    good: 'Good',
    bad: 'Bad',
  }));
  const start = 2 ** n - 1;
  return {
    id: 'random',
    title: 'Random',
    story: '',
    parts,
    tests,
    dead: n - 1,
    start,
    source: 'Test',
  };
}

/**
 * Brute force: the average minutes from a list of suspects, trying every possible sequence.
 * It uses plain arrays, saves nothing, and shares no code with solver.ts on purpose.
 */
export function bruteForce(c: Case, suspects: number[]): number {
  const total = suspects.reduce((s, i) => s + (c.parts[i]?.prior ?? 0), 0);
  const share = (list: number[]): number =>
    list.reduce((s, i) => s + (c.parts[i]?.prior ?? 0), 0) / total;
  const options: number[] = [];
  for (const t of c.tests) {
    const bad = suspects.filter((i) => Math.floor(t.failMask / 2 ** i) % 2 === 1);
    const good = suspects.filter((i) => !bad.includes(i));
    if (bad.length && good.length)
      options.push(t.min + share(bad) * bruteForce(c, bad) + share(good) * bruteForce(c, good));
  }
  for (const i of suspects) {
    const rest = suspects.filter((k) => k !== i);
    const cost = c.parts[i]?.swapMin ?? 0;
    options.push(cost + (rest.length ? share(rest) * bruteForce(c, rest) : 0));
  }
  return Math.min(...options);
}

/** Any legal move at all, including silly ones. */
export function anyMove(c: Case, rnd: () => number): Action {
  const k = Math.floor(rnd() * (c.tests.length + c.parts.length));
  return k < c.tests.length ? { kind: 'test', i: k } : { kind: 'swap', i: k - c.tests.length };
}

/** The suspects in a number, as a list. */
export const listOf = (c: Case, S: number): number[] =>
  c.parts.map((_, i) => i).filter((i) => has(S, i));
