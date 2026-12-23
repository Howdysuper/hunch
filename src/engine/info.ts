/**
 * info.ts
 * What it does: measures how much a check is expected to tell you, in bits.
 * Why it exists: it lets us show that the check with the most information is not always the
 * best one, because it may take longer. One bit is a fair yes-or-no question.
 */
import type { Solver } from './solver';
import type { Test } from './types';

/** Expected information from one check (Shannon entropy of its two outcomes). */
export function infoBits(solver: Solver, S: number, t: Pick<Test, 'failMask'>): number {
  const p = solver.weight(S & t.failMask) / solver.weight(S); // chance it reads bad
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}
