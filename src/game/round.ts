/**
 * round.ts
 * What it does: the rules of one round: what is known, what happened, is it fixed.
 * Why it exists: a round is only a case, a hidden fault and a list of moves. Everything on the
 * screen is worked out from those three, so the review can replay any moment exactly.
 */
import type { Machine } from '../builder/buildCase';
import type { Action } from '../engine/types';
import { readsBad, step } from '../engine/grade';
import { count, has } from '../engine/solver';
import { plural } from './words';

/** Where a round came from, so the app knows what to offer next. */
export type Source =
  | { kind: 'ready' | 'lesson' | 'mine'; id: string }
  | { kind: 'class'; code: string; nickname: string };

export interface Round {
  c: Machine;
  source: Source;
  /** The round number. The same number always hides the same fault. */
  number: number;
  fault: number;
  /** Moves already made for the learner. Free, and not graded. */
  opening: Action[];
  moves: Action[];
  /** This round comes with help, so it is not saved as a score. */
  guided?: boolean;
}

export type PartState = 'suspect' | 'cleared' | 'replaced' | 'fixed' | 'aside';

/** Everything the diagram needs to draw one moment. */
export interface Moment {
  S: number;
  fixed: boolean;
  parts: PartState[];
  /** The latest reading for each check, or null if it has not been run. */
  readings: ('good' | 'bad' | null)[];
  /** The part where the last move happened, or null. The crossing-off spreads from here. */
  lastAt: number | null;
  last: Action | null;
}

/** The situation after the first `upTo` moves (all of them by default). */
export function momentOf(r: Round, upTo = r.moves.length): Moment {
  const made = [...r.opening, ...r.moves.slice(0, upTo)];
  const S = made.reduce((s, a) => step(r.c, s, a, r.fault), r.c.start);
  const ran = new Set(made.filter((a) => a.kind === 'test').map((a) => a.i));
  const swapped = new Set(made.filter((a) => a.kind === 'swap').map((a) => a.i));
  const fixed = swapped.has(r.fault);
  const stateOf = (i: number): PartState => {
    if (fixed && i === r.fault) return 'fixed';
    if (swapped.has(i)) return 'replaced';
    if (!has(r.c.start, i)) return 'aside';
    return has(S, i) ? 'suspect' : 'cleared';
  };
  const last = made.at(-1);
  return {
    S,
    fixed,
    last: last ?? null,
    lastAt: last ? (last.kind === 'swap' ? last.i : (r.c.tests[last.i]?.at ?? null)) : null,
    parts: r.c.parts.map((_, i) => stateOf(i)),
    readings: r.c.tests.map((_, i) => {
      if (!ran.has(i)) return null;
      return readsBad(r.c, i, r.fault) ? 'bad' : 'good';
    }),
  };
}

/** One line that says what the last move showed. */
export function describeLast(r: Round): string {
  const last = r.moves.at(-1);
  const now = momentOf(r);
  if (!last) {
    const [first] = r.opening;
    const left = plural(count(now.S), 'suspect');
    if (first) return `One check is already done for you. ${left} left. What next?`;
    return 'One part is broken. Find it in the fewest minutes.';
  }
  const before = count(momentOf(r, r.moves.length - 1).S);
  const after = count(now.S);
  if (now.fixed) return `Fixed. It was: ${r.c.parts[r.fault]?.name ?? ''}.`;
  const change =
    before === after
      ? `Still ${plural(after, 'suspect')}.`
      : `${plural(before, 'suspect')} became ${after}.`;
  if (last.kind === 'swap') return `${r.c.parts[last.i]?.name ?? ''} was not the fault. ${change}`;
  const t = r.c.tests[last.i];
  return `${now.readings[last.i] === 'bad' ? t?.bad : t?.good}. ${change}`;
}
