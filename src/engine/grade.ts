/**
 * grade.ts
 * What it does: grades one move, and applies one move.
 * Why it exists: Hunch scores the decision, not the luck. A lucky guess still loses minutes.
 */
import type { Action, Case, Grade, Habit } from './types';
import { has, type Solver } from './solver';

/** Below this many minutes a move counts as perfect (computer rounding, not a real loss). */
const NOTHING = 1e-6;

/** Lost minutes as a share of the position's value: under 5% is good, under 25% is a slip. */
const GOOD_BELOW = 0.05;
const SLIP_BELOW = 0.25;

/** Which habit does this move show? */
function habitOf(c: Pick<Case, 'tests'>, S: number, a: Action, lost: number): Habit | 'none' {
  if (a.kind === 'test') {
    const mask = c.tests[a.i]?.failMask ?? 0;
    const couldOnlyReadOneWay = !(S & mask) || !(S & ~mask);
    if (couldOnlyReadOneWay) return 'already-knew';
    return lost > NOTHING ? 'weak-split' : 'none';
  }
  if (!has(S, a.i)) return 'ruled-out-part';
  return lost > NOTHING ? 'swapped-too-early' : 'none';
}

/** Minutes lost = the cost of your move minus the cost of the best move. */
export function gradeMove(
  c: Pick<Case, 'tests'>,
  solver: Solver,
  S: number,
  a: Action,
): { lost: number; grade: Grade; tag: Habit | 'none' } {
  const value = solver.V(S);
  const lost = Math.max(0, solver.Q(S, a) - value);
  const tag = habitOf(c, S, a, lost);
  const share = lost / value;
  let grade: Grade = 'miss';
  if (lost < NOTHING) grade = 'best';
  else if (tag === 'already-knew' || tag === 'ruled-out-part') grade = 'wasted';
  else if (share < GOOD_BELOW) grade = 'good';
  else if (share < SLIP_BELOW) grade = 'slip';
  return { lost, grade, tag };
}

/** Did this check read bad when part `fault` is the broken one? */
export const readsBad = (c: Pick<Case, 'tests'>, test: number, fault: number): boolean =>
  has(c.tests[test]?.failMask ?? 0, fault);

/** The suspects left after a move, or 0 if the move fixed the fault. */
export function step(c: Pick<Case, 'tests'>, S: number, a: Action, fault: number): number {
  if (a.kind === 'swap') return a.i === fault ? 0 : S & ~(1 << a.i);
  const mask = c.tests[a.i]?.failMask ?? 0;
  return readsBad(c, a.i, fault) ? S & mask : S & ~mask;
}

/** Decision score: 100 means no minutes lost. V is the value at the start of the case. */
export const decisionScore = (startValue: number, totalLost: number): number =>
  Math.round((100 * startValue) / (startValue + totalLost));
