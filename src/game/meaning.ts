/**
 * meaning.ts
 * What it does: says what the last answer means.
 * Why it exists: "3 suspects became 1" is true, but it does not say why. The reason is the thing
 * Hunch teaches, so it is on the screen after every check. Nothing here is written for one case:
 * the sentences come from the drawing.
 */
import { count, has } from '../engine/solver';
import type { Test } from '../engine/types';
import { momentOf, type Round } from './round';

/** The names of the parts in a list of suspects. */
export const namesIn = (r: Round, S: number): string[] =>
  r.c.parts.filter((_, i) => has(S, i)).map((p) => p.name);

/** ["A", "B", "C"] → "A, B or C". */
export const either = (names: string[]): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} or ${names.at(-1) ?? ''}`;

/** Does this check see every part before it, as most checks do? */
function seesWholePath(r: Round, test: Test): boolean {
  for (let i: number | null = test.at; i !== null; i = r.c.parts[i]?.fedBy ?? null)
    if (!has(test.failMask, i)) return false;
  return true;
}

/** What the last check proved, and which parts it cleared. Null if it cleared nothing. */
export function proof(r: Round): { shows: string; cleared: string[] } | null {
  const last = r.moves.at(-1);
  const test = last?.kind === 'test' ? r.c.tests[last.i] : undefined;
  if (!last || !test) return null;
  const now = momentOf(r);
  const cleared = namesIn(r, momentOf(r, r.moves.length - 1).S & ~now.S);
  if (cleared.length === 0) return null;
  const at = r.c.parts[test.at];
  const place = at?.name ?? '';
  const good = now.readings[last.i] === 'good';
  if (count(test.failMask) === 1)
    return { shows: good ? `${place} is fine.` : `The trouble is at ${place}.`, cleared };
  if (!seesWholePath(r, test)) {
    const names = namesIn(r, test.failMask);
    return {
      shows: good ? `${names.join(' and ')} are fine.` : `The trouble is at ${either(names)}.`,
      cleared,
    };
  }
  if (good) return { shows: `Everything up to ${place} works.`, cleared };
  // A part beside the broken line can show the trouble without being a suspect itself.
  const where = has(r.c.start, test.at) ? `at ${place} or before it` : `before ${place}`;
  return { shows: `The trouble is ${where}.`, cleared };
}

/** The line under the reading: what it means, and what to do when only one suspect is left. */
export function meaning(r: Round): string {
  const { S, fixed } = momentOf(r);
  if (fixed) return '';
  if (r.moves.length === 0 && r.opening.length === 0)
    return 'Blue tags are checks: tap one to clear parts. Tap a part to fix it.';
  const found = proof(r);
  const reason = found ? `${found.shows} Cleared: ${found.cleared.join(', ')}.` : '';
  const only =
    count(S) === 1 ? `One suspect left: ${namesIn(r, S).join('')}. Tap it to fix it.` : '';
  return [reason, only].filter(Boolean).join(' ');
}
