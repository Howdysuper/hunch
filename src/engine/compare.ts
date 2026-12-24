/**
 * compare.ts
 * What it does: works out how long a case takes when you just check everything in order.
 * Why it exists: the gap between that and the best plan is the case's difficulty. A case where
 * checking in order is nearly perfect does not teach much.
 */
import type { Case } from './types';
import { has, makeSolver } from './solver';

/** Average minutes when you run checks first to last, then replace what is left in order. */
export function inOrderMinutes(c: Pick<Case, 'parts' | 'tests' | 'start'>): number {
  const weight = makeSolver(c).weight;
  const from = (S: number): number => {
    const t = c.tests.find((x) => S & x.failMask && S & ~x.failMask);
    if (t) {
      const bad = S & t.failMask;
      const good = S & ~t.failMask;
      return t.min + (weight(bad) * from(bad) + weight(good) * from(good)) / weight(S);
    }
    const i = c.parts.findIndex((_, k) => has(S, k));
    const part = c.parts[i];
    if (!part) return 0;
    const rest = S & ~(1 << i);
    return part.swapMin + (rest ? (1 - part.prior / weight(S)) * from(rest) : 0);
  };
  return from(c.start);
}

/** Share of time the best plan saves over checking in order: 0.3 means 30% faster. */
export function headroom(c: Pick<Case, 'parts' | 'tests' | 'start'>): number {
  return 1 - makeSolver(c).V(c.start) / inOrderMinutes(c);
}
