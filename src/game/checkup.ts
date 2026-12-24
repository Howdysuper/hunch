/**
 * checkup.ts
 * What it does: grades the one move someone makes on each checkup machine, and compares the half
 * they took before practice with the half they took after.
 * Why it exists: a higher score on a case you have already seen proves nothing. These machines are
 * new each time, and the only thing that carries over is how you think.
 */
import { PAIRS, question } from '../cases/checkup';
import { gradeMove, step } from '../engine/grade';
import { makeSolver } from '../engine/solver';
import type { Action } from '../engine/types';

/** One answer: the first move on one machine. */
export interface Pick {
  pair: string;
  action: Action;
  /** Extra minutes this move costs on average, compared with the best one. */
  lost: number;
  best: boolean;
}

/** One person's checkup on this device. */
export interface Checkup {
  id: string;
  /** "Player 3". Nobody types a name. */
  player: number;
  at: number;
  /** Half the players see form 0 first and half see form 1, in case one is easier. */
  first: 0 | 1;
  before: Pick[];
  after: Pick[];
  /** Cases played between the two halves. */
  practiced: number;
}

/** Grade a first move on one checkup machine. */
export function gradePick(pairId: string, form: 0 | 1, action: Action): Pick {
  const pair = PAIRS.find((p) => p.id === pairId);
  if (!pair) throw new Error(`There is no checkup machine called ${pairId}.`);
  const { c, opening, fault } = question(pair, form);
  const S = opening.reduce((s, a) => step(c, s, a, fault), c.start);
  const { lost, grade } = gradeMove(c, makeSolver(c), S, action);
  return { pair: pairId, action, lost, best: grade === 'best' };
}

export interface Half {
  /** How many first moves were the best one, out of all the machines. */
  best: number;
  /** Average extra minutes for each machine. */
  extra: number;
}

export const halfOf = (picks: readonly Pick[]): Half => ({
  best: picks.filter((p) => p.best).length,
  extra: picks.reduce((sum, p) => sum + p.lost, 0) / Math.max(1, picks.length),
});

export const isDone = (c: Checkup): boolean => c.after.length === PAIRS.length;

/** The average of everyone who finished both halves, or null if nobody has. */
export function groupOf(
  all: readonly Checkup[],
): { people: number; before: Half; after: Half } | null {
  const done = all.filter(isDone);
  if (!done.length) return null;
  const mean = (halves: Half[]): Half => ({
    best: halves.reduce((sum, h) => sum + h.best, 0) / halves.length,
    extra: halves.reduce((sum, h) => sum + h.extra, 0) / halves.length,
  });
  return {
    people: done.length,
    before: mean(done.map((c) => halfOf(c.before))),
    after: mean(done.map((c) => halfOf(c.after))),
  };
}
