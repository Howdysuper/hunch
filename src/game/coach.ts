/**
 * coach.ts
 * What it does: compares one move with the best move that was open at the time.
 * Why it exists: a grade at the end comes too late to change the next move. The coach puts both
 * moves side by side right away: what each one could leave, and how long it takes on average.
 * It uses the same solver and the same grades as the review, so they can never disagree.
 */
import { gradeMove } from '../engine/grade';
import { count, makeSolver, type Solver } from '../engine/solver';
import type { Action, Case, Grade } from '../engine/types';
import { HABITS } from './habits';
import { explain, moveName, oddsFor, timeOf, whyNot, type Position } from './explain';

/** One thing a move can lead to. */
export interface Outcome {
  when: 'good' | 'bad' | 'fixed' | 'not fixed' | 'no change';
  chance: number;
  /** Suspects left if it happens. */
  left: number;
  /** Average minutes still to go after that. */
  then: number;
}

/** One move, drawn as one lane of the race. */
export interface Lane {
  action: Action;
  name: string;
  minutes: number;
  outcomes: Outcome[];
  /**
   * Average minutes from here until the machine is fixed, with this move first: its own minutes,
   * plus each outcome's `then` times its chance.
   */
  total: number;
}

export interface Coaching {
  grade: Grade;
  lost: number;
  title: string;
  why: string;
  /** What to take to the next machine, or null after a best move. */
  rule: string | null;
  yours: Lane;
  /** Null if yours was the best move. */
  better: Lane | null;
}

function outcomesOf(c: Case, solver: Solver, S: number, a: Action): Outcome[] {
  const share = (part: number): number => solver.weight(part) / solver.weight(S);
  if (a.kind === 'swap') {
    const it = S & (1 << a.i);
    if (!it) return [{ when: 'no change', chance: 1, left: count(S), then: solver.V(S) }];
    const fixed: Outcome = { when: 'fixed', chance: share(it), left: 0, then: 0 };
    if (S === it) return [fixed];
    const rest = S & ~it;
    return [
      fixed,
      { when: 'not fixed', chance: share(rest), left: count(rest), then: solver.V(rest) },
    ];
  }
  const bad = S & (c.tests[a.i]?.failMask ?? 0);
  const good = S & ~bad;
  if (!bad || !good) return [{ when: 'no change', chance: 1, left: count(S), then: solver.V(S) }];
  return [
    { when: 'good', chance: share(good), left: count(good), then: solver.V(good) },
    { when: 'bad', chance: share(bad), left: count(bad), then: solver.V(bad) },
  ];
}

/** What the coach says first. `lucky` is the chance of a repair that worked, or null. */
function titleFor(grade: Grade, a: Action, lucky: number | null): string {
  if (grade === 'best') return 'Best move!';
  if (lucky !== null)
    return lucky < 0.5
      ? 'It worked, but it was a gamble.'
      : 'It worked, but there was a faster move.';
  if (grade === 'good') return 'Good move. One was a little faster.';
  if (grade === 'slip') return 'Not bad, but there was a faster move.';
  if (grade === 'miss') return 'Ouch. There was a much faster move.';
  return a.kind === 'test' ? 'We already knew that one.' : 'That part was already cleared.';
}

/** Compare a move made with suspects S against the best move. `after` is what it left. */
export function coach(c: Case, S: number, action: Action, after: number): Coaching {
  const solver = makeSolver(c);
  const { lost, grade, tag } = gradeMove(c, solver, S, action);
  const best = solver.best(S);
  const position: Position = { c, solver, S, action, best, lost, tag, fixed: after === 0 };
  const lane = (a: Action): Lane => ({
    action: a,
    name: moveName(c, a),
    minutes: timeOf(c, a),
    outcomes: outcomesOf(c, solver, S, a),
    total: solver.Q(S, a),
  });
  const isBest = tag === 'none';
  return {
    grade,
    lost,
    title: titleFor(grade, action, after === 0 ? oddsFor(position, action.i) : null),
    why: isBest ? explain(position).text : whyNot(position),
    rule: tag === 'none' ? null : HABITS[tag].idea,
    yours: lane(action),
    better: isBest ? null : lane(best),
  };
}
