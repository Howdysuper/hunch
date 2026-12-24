/**
 * jobs.ts
 * What it does: the slow work, as plain functions: coaching a move, reviewing a round, planning
 * what Wren thinks, and studying a case.
 * Why it exists: the worker runs these in the background, and tests run them directly.
 */
import type { Action, Case } from '../engine/types';
import { headroom, inOrderMinutes } from '../engine/compare';
import { makeSolver } from '../engine/solver';
import { lookAlikes } from '../builder/validate';
import { coach } from '../game/coach';
import { planDemo } from '../game/demo';
import { moveName } from '../game/explain';
import { reviewRound, type Review } from '../game/review';

/** What the builder and the case list show about a case. */
export interface Study {
  value: number;
  inOrder: number;
  /** Share of time the best plan saves over checking in order. */
  headroom: number;
  bestFirst: Action;
  bestFirstName: string;
  /** Groups of suspects no check can tell apart. */
  lookAlikes: string[][];
}

export interface Jobs {
  review: (c: Case, fault: number, moves: Action[], opening: Action[]) => Review;
  coach: typeof coach;
  demo: typeof planDemo;
  study: (c: Case) => Study;
}

export const jobs: Jobs = {
  review: reviewRound,
  coach,
  demo: planDemo,
  study: (c) => {
    const solver = makeSolver(c);
    const bestFirst = solver.best(c.start);
    return {
      value: solver.V(c.start),
      inOrder: inOrderMinutes(c),
      headroom: headroom(c),
      bestFirst,
      bestFirstName: moveName(c, bestFirst),
      lookAlikes: lookAlikes(c),
    };
  },
};
