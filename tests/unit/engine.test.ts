/** engine.test.ts: the solver against brute force, and the robot case (src/cases/robot.ts) in numbers. */
import { describe, expect, it } from 'vitest';
import { buildCase } from '../../src/builder/buildCase';
import { robot as robotDrawing } from '../../src/cases/robot';
import { decisionScore, gradeMove, step } from '../../src/engine/grade';
import { infoBits } from '../../src/engine/info';
import { count, makeSolver } from '../../src/engine/solver';
import type { Action } from '../../src/engine/types';
import { chooseFault, randomFrom } from '../../src/game/rng';
import { bruteForce, listOf, randomCase } from './helpers';

const robot = buildCase(robotDrawing, 'robot');
const solver = makeSolver(robot);
const test_ = (i: number): Action => ({ kind: 'test', i });
const swap = (i: number): Action => ({ kind: 'swap', i });

describe('the robot case', () => {
  it('has six checks, and each one covers one part more', () => {
    expect(robot.tests.map((t) => listOf(robot, t.failMask))).toEqual([
      [0],
      [0, 1],
      [0, 1, 2],
      [0, 1, 2, 3],
      [0, 1, 2, 3, 4],
      [0, 1, 2, 3, 4, 5],
    ]);
  });

  it('starts at 11.11 minutes, and the hub light is the best first move', () => {
    expect(solver.V(robot.start)).toBeCloseTo(11.11, 2);
    expect(robot.tests[solver.best(robot.start).i]?.name).toBe('Is the hub light on?');
    expect(solver.best(robot.start).kind).toBe('test');
  });

  it('knows what each first move costs on average', () => {
    const cost = (a: Action): number => solver.Q(robot.start, a);
    expect(cost(test_(5))).toBeCloseTo(11.5, 2);
    expect(cost(swap(0))).toBeCloseTo(12.11, 2);
    expect(cost(test_(2))).toBeCloseTo(12.67, 2);
    expect(cost(swap(5))).toBeCloseTo(24.89, 2);
    const bits = (i: number): number =>
      infoBits(solver, robot.start, robot.tests[i] ?? { failMask: 0 });
    expect(bits(3)).toBeCloseTo(0.99, 2);
    expect(bits(5)).toBeCloseTo(0.65, 2);
    expect(bits(2)).toBeCloseTo(1.0, 2);
  });

  it('grades a game with six moves, from best to miss', () => {
    const fault = 4;
    const moves = [swap(0), test_(0), test_(3), swap(5), test_(4), swap(4)];
    let S = robot.start;
    const lost: number[] = [];
    const grades: string[] = [];
    for (const a of moves) {
      const g = gradeMove(robot, solver, S, a);
      lost.push(Number(g.lost.toFixed(2)));
      grades.push(g.grade);
      S = step(robot, S, a, fault);
    }
    expect(lost).toEqual([1, 2, 0, 12.38, 2, 0]);
    expect(grades).toEqual(['slip', 'wasted', 'best', 'miss', 'miss', 'best']);
    expect(S).toBe(0);
    const total = lost.reduce((a, b) => a + b, 0);
    expect(decisionScore(solver.V(robot.start), total)).toBe(39);
  });
});

describe('the solver', () => {
  it('equals brute force on 300 random five-part cases', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const c = randomCase(seed, 5);
      expect(makeSolver(c).V(c.start)).toBeCloseTo(bruteForce(c, listOf(c, c.start)), 9);
    }
  });

  it('grades a move that ties for best as best', () => {
    // Two identical parts with no checks: replacing either one first is equally good.
    const part = { prior: 1, swapMin: 4, fedBy: null };
    const c = {
      parts: [
        { name: 'A', ...part },
        { name: 'B', ...part },
      ],
      tests: [],
    };
    const s = makeSolver(c);
    expect(gradeMove(c, s, 3, swap(0)).grade).toBe('best');
    expect(gradeMove(c, s, 3, swap(1))).toEqual({ lost: 0, grade: 'best', tag: 'none' });
  });

  it('always scores the best plan 100', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const c = randomCase(seed, 8);
      const s = makeSolver(c);
      const fault = chooseFault(c, seed);
      let total = 0;
      for (let S = c.start; S;) {
        const a = s.best(S);
        total += gradeMove(c, s, S, a).lost;
        S = step(c, S, a, fault);
      }
      expect(decisionScore(s.V(c.start), total)).toBe(100);
    }
  });

  it('grades a check that can only give one answer as wasted', () => {
    const afterLight = robot.start & ~0b1111; // the hub light was on, so parts 0 to 3 are clear
    expect(gradeMove(robot, solver, afterLight, test_(0))).toMatchObject({
      grade: 'wasted',
      tag: 'already-knew',
      lost: 2,
    });
    expect(gradeMove(robot, solver, afterLight, swap(0))).toMatchObject({
      grade: 'wasted',
      tag: 'ruled-out-part',
      lost: 3,
    });
  });
});

describe('choosing the fault', () => {
  it('is repeatable and follows the weights', () => {
    expect(chooseFault(robot, 4821)).toBe(chooseFault(robot, 4821));
    const tally = robot.parts.map(() => 0);
    for (let seed = 0; seed < 9000; seed++) {
      const f = chooseFault(robot, seed);
      tally[f] = (tally[f] ?? 0) + 1;
    }
    const total = robot.parts.reduce((s, p) => s + p.prior, 0);
    robot.parts.forEach((p, i) => expect((tally[i] ?? 0) / 9000).toBeCloseTo(p.prior / total, 1));
  });

  it('gives numbers from 0 up to 1', () => {
    const rnd = randomFrom(7);
    for (let i = 0; i < 1000; i++) expect(rnd()).toBeLessThan(1);
    expect(count(0b1011)).toBe(3);
  });
});
