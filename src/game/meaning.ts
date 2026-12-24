/**
 * meaning.ts
 * What it does: says what the last answer means.
 * Why it exists: "3 suspects became 1" is true, but it does not say why. The reason is the thing
 * Hunch teaches, so it is on the screen after every check. Nothing here is written for one case:
 * the sentences come from the drawing.
 */
import { count, has } from '../engine/solver';
import { momentOf, type Round } from './round';

/** The names of the parts in a list of suspects. */
export const namesIn = (r: Round, S: number): string[] =>
  r.c.parts.filter((_, i) => has(S, i)).map((p) => p.name);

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
  const isSource = at?.fedBy === null;
  if (now.readings[last.i] === 'good')
    return { shows: isSource ? `${place} is fine.` : `Everything up to ${place} works.`, cleared };
  if (isSource) return { shows: `The trouble is at ${place}.`, cleared };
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
