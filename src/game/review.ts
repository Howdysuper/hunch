/**
 * review.ts
 * What it does: takes a finished round and grades every move in it.
 * Why it exists: the review is the lesson. It compares each decision with the best plan.
 */
import type { Action, Case, Habit, Move } from '../engine/types';
import { decisionScore, gradeMove, step } from '../engine/grade';
import { makeSolver, type Solver } from '../engine/solver';
import { explain, type Explained } from './explain';
import { minutes } from './words';

/** One move in the review. */
export interface ReviewedMove extends Move, Explained {
  minutes: number;
}

export interface Review {
  moves: ReviewedMove[];
  yourMinutes: number;
  /** What the best plan would have done with this same fault, and how long it takes. */
  perfect: Action[];
  perfectMinutes: number;
  /** Average minutes for the best plan before anyone knows the fault. */
  startValue: number;
  totalLost: number;
  score: number;
  habits: Record<Habit, number>;
  /** The habit that cost the most, or null if nothing was lost. */
  topHabit: Habit | null;
  /** Index of the most expensive move, or null if nothing was lost. */
  worst: number | null;
}

/** Totals below this are rounding, not lost minutes. */
const NOTHING = 1e-6;

const minutesOf = (c: Case, a: Action): number =>
  (a.kind === 'test' ? c.tests[a.i]?.min : c.parts[a.i]?.swapMin) ?? 0;

/** Minutes for a list of moves. */
export const totalMinutes = (c: Case, moves: readonly Action[]): number =>
  moves.reduce((sum, a) => sum + minutesOf(c, a), 0);

/** The moves the best plan makes when part `fault` is the broken one. */
export function perfectPlay(c: Case, solver: Solver, start: number, fault: number): Action[] {
  const out: Action[] = [];
  for (let S = start; S;) {
    const a = solver.best(S);
    out.push(a);
    S = step(c, S, a, fault);
  }
  return out;
}

const noHabits = (): Record<Habit, number> => ({
  'swapped-too-early': 0,
  'already-knew': 0,
  'weak-split': 0,
  'ruled-out-part': 0,
});

/** The habit with the most lost minutes, or null. */
export function biggest(habits: Record<Habit, number>): Habit | null {
  const [top] = (Object.entries(habits) as [Habit, number][]).sort((a, b) => b[1] - a[1]);
  return top && top[1] > NOTHING ? top[0] : null;
}

/**
 * Your time against the best plan on this fault, split into choices and luck. The two add up to
 * the gap: the choices are the lost minutes, and luck is everything they do not explain. The best
 * plan is the fastest on average, so with luck you can beat it.
 *
 * Luck has two halves: you can be slower than choices like yours usually are, and the best plan can
 * be faster than it usually is. The sentence names the bigger half.
 */
export function whereTimeWent(r: Review): string {
  const gap = r.yourMinutes - r.perfectMinutes;
  // Round first, so that the numbers on the screen add up.
  const lost = Math.round(r.totalLost * 10) / 10;
  const luck = Math.round((gap - lost) * 10) / 10;
  const against =
    gap === 0
      ? 'the same time as the best plan'
      : `${minutes(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than the best plan`;
  if (lost === 0 && luck === 0) return 'You took the same time as the best plan.';
  if (lost === 0) return `You took ${against}, and that was all luck. Your choices lost nothing.`;
  if (luck === 0) return `You took ${against}, and all of it came from your choices.`;
  const planWasQuick = r.startValue - r.perfectMinutes;
  const youWereSlow = r.yourMinutes - r.startValue - r.totalLost;
  if (luck > 0) {
    const whose =
      planWasQuick > youWereSlow
        ? 'the best plan found this fault sooner than it usually does'
        : 'your moves found this fault later than they usually would';
    return `You took ${against}. Your choices cost ${minutes(lost)} of that. The other ${minutes(luck)} was luck: ${whose}.`;
  }
  const whose =
    planWasQuick < youWereSlow
      ? 'the best plan found this fault later than it usually does'
      : 'your moves found this fault sooner than they usually would';
  return `You took ${against}, thanks to luck: ${whose}. On average, choices like yours cost ${minutes(lost)} more than the best plan.`;
}

/** Grade a whole round. `opening` moves were made for the learner and are not graded. */
export function reviewRound(
  c: Case,
  fault: number,
  played: readonly Action[],
  opening: readonly Action[] = [],
): Review {
  const solver = makeSolver(c);
  const start = opening.reduce((S, a) => step(c, S, a, fault), c.start);
  const habits = noHabits();
  const moves: ReviewedMove[] = [];
  let S = start;
  for (const action of played) {
    const { lost, grade, tag } = gradeMove(c, solver, S, action);
    const after = step(c, S, action, fault);
    const best = solver.best(S);
    const fixed = after === 0;
    const reason = explain({ c, solver, S, action, best, lost, tag, fixed });
    moves.push({
      before: S,
      action,
      after,
      lost,
      grade,
      tag,
      best,
      minutes: minutesOf(c, action),
      ...reason,
    });
    if (tag !== 'none') habits[tag] += lost;
    S = after;
  }
  const totalLost = moves.reduce((sum, m) => sum + m.lost, 0);
  const perfect = perfectPlay(c, solver, start, fault);
  const costliest = moves.reduce((top, m, i) => (m.lost > (moves[top]?.lost ?? 0) ? i : top), 0);
  return {
    moves,
    yourMinutes: totalMinutes(c, played),
    perfect,
    perfectMinutes: totalMinutes(c, perfect),
    startValue: solver.V(start),
    totalLost,
    score: decisionScore(solver.V(start), totalLost),
    habits,
    topHabit: biggest(habits),
    worst: totalLost > NOTHING ? costliest : null,
  };
}
