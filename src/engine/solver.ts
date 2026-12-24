/**
 * solver.ts
 * What it does: works out the best plan for a case with exactly one broken part.
 * Why it exists: every grade, score and hint in Hunch comes from the numbers made here.
 *
 * The question it answers for any list of suspects: "On average, how many more minutes will
 * this take if I play perfectly?" That number is the VALUE of the list, written V.
 *
 * How: try every useful move, work out the cost of each, keep the cheapest. The cost of a
 * move needs the value of a shorter list, so V calls itself until one suspect is left.
 * Answers are saved in `memo` so no list is ever worked out twice (memoization). Solving
 * small lists once and reusing them is called dynamic programming.
 */
import type { Action, Case } from './types';

/** The answers the rest of the app asks for. */
export interface Solver {
  /** Average minutes left from this suspect list with the best plan. */
  V: (S: number) => number;
  /** Average minutes left if you make this move now and play perfectly afterward. */
  Q: (S: number, a: Action) => number;
  /** Moves worth considering: checks that split the list, and replacing a suspect. */
  actions: (S: number) => Action[];
  /** The cheapest move. If two tie, the first one listed wins. */
  best: (S: number) => Action;
  /** Total weight of a suspect list. */
  weight: (S: number) => number;
  /** How many lists have been solved so far. */
  states: () => number;
}

/** The two parts of a case that the best plan depends on. */
export type Solvable = Pick<Case, 'parts' | 'tests'>;

/** Is part i switched on in this list? Slide its bit to the end and look at it. */
export const has = (S: number, i: number): boolean => ((S >> i) & 1) === 1;

/** How many suspects are in the list? */
export function count(S: number): number {
  let n = 0;
  for (let rest = S; rest; rest &= rest - 1) n++; // each step switches off the lowest "on" bit
  return n;
}

/** Two moves within this many minutes of each other count as a tie (computer rounding). */
const TIE = 1e-9;

/** Build a solver for one case. */
export function makeSolver(c: Solvable): Solver {
  const memo = new Map<number, number>();

  const weight = (S: number): number =>
    c.parts.reduce((sum, part, i) => (has(S, i) ? sum + part.prior : sum), 0);

  function costOfTest(S: number, i: number): number {
    const t = c.tests[i];
    if (!t) return Infinity;
    const bad = S & t.failMask; // suspects that would make this check read bad
    const good = S & ~t.failMask; // suspects that would leave it reading good
    // If one side is empty we already knew the answer: we pay the minutes and learn nothing.
    if (!bad || !good) return t.min + V(S);
    return t.min + (weight(bad) * V(bad) + weight(good) * V(good)) / weight(S);
  }

  function costOfSwap(S: number, i: number): number {
    const part = c.parts[i];
    if (!part) return Infinity;
    const chance = has(S, i) ? part.prior / weight(S) : 0; // chance this is the broken part
    const rest = S & ~(1 << i); // if it was not, cross it off and keep going
    return part.swapMin + (rest && chance < 1 ? (1 - chance) * V(rest) : 0);
  }

  const Q = (S: number, a: Action): number =>
    a.kind === 'test' ? costOfTest(S, a.i) : costOfSwap(S, a.i);

  function actions(S: number): Action[] {
    const out: Action[] = [];
    c.tests.forEach((t, i) => {
      if (S & t.failMask && S & ~t.failMask) out.push({ kind: 'test', i });
    });
    c.parts.forEach((_, i) => {
      if (has(S, i)) out.push({ kind: 'swap', i });
    });
    return out;
  }

  function V(S: number): number {
    const saved = memo.get(S);
    if (saved !== undefined) return saved;
    let lowest = Infinity;
    for (const a of actions(S)) lowest = Math.min(lowest, Q(S, a));
    memo.set(S, lowest);
    return lowest;
  }

  const best = (S: number): Action =>
    actions(S).reduce((b, a) => (Q(S, a) < Q(S, b) - TIE ? a : b));

  return { V, Q, actions, best, weight, states: () => memo.size };
}
