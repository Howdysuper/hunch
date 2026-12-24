/**
 * guide.ts
 * What it does: says what the last answer means, and leads a new player through one round.
 * Why it exists: "3 suspects became 1" is true, but it does not say why. The reason is the thing
 * Hunch teaches, so it is on the screen after every check. Nothing here is written for one case:
 * the sentences come from the drawing, and the pinned move comes from the solver that grades.
 */
import { count, has, makeSolver } from '../engine/solver';
import type { Action } from '../engine/types';
import { momentOf, type Round } from './round';
import { startReady, type Start } from './sources';
import { minutes, plural } from './words';

/** Round 1000 of the flashlight hides the fault in the bulb, so one check clears two parts. */
export const GUIDED_ROUND = 1000;

/** The round that comes with help. It is a real round: only the pins and the words are extra. */
export const startGuided = (): Start & { number: number; guided: boolean } => ({
  ...startReady('flashlight'),
  number: GUIDED_ROUND,
  guided: true,
});

/** The names of the parts in a list of suspects. */
const names = (r: Round, S: number): string[] =>
  r.c.parts.filter((_, i) => has(S, i)).map((p) => p.name);

/** Why the last check cleared what it cleared. Empty if it cleared nothing. */
function reason(r: Round): string {
  const last = r.moves.at(-1);
  const test = last?.kind === 'test' ? r.c.tests[last.i] : undefined;
  if (!last || !test) return '';
  const now = momentOf(r);
  const cleared = names(r, momentOf(r, r.moves.length - 1).S & ~now.S);
  if (cleared.length === 0) return '';
  const at = r.c.parts[test.at];
  const place = at?.name ?? '';
  const isSource = at?.fedBy === null;
  const list = `Cleared: ${cleared.join(', ')}.`;
  if (now.readings[last.i] === 'good')
    return isSource ? list : `Everything up to ${place} works. ${list}`;
  if (isSource) return `The trouble is at ${place}. ${list}`;
  // A part beside the broken line can show the trouble without being a suspect itself.
  const where = has(r.c.start, test.at) ? `at ${place} or before it` : `before ${place}`;
  return `The trouble is ${where}. ${list}`;
}

/** The line under the reading: what it means, and what to do when only one suspect is left. */
export function meaning(r: Round): string {
  const { S, fixed } = momentOf(r);
  if (fixed) return '';
  if (r.moves.length === 0 && r.opening.length === 0)
    return 'Blue tags are checks: tap one to clear parts. Tap a part to fix it.';
  const only = count(S) === 1 ? `One suspect left: ${names(r, S).join('')}. Tap it to fix it.` : '';
  return [reason(r), only].filter(Boolean).join(' ');
}

/** One thing the guide says, and where it points. */
export interface Step {
  /** The main line on the meter. Null means: say what just happened, as in any round. */
  say: string | null;
  more: string;
  /** The move to pin, and what the pin says. */
  point?: Action;
  pin?: string;
  /** Does this step wait for "Next"? The others wait for a move. */
  next?: boolean;
}

/** How many steps are only for reading. Making a move skips the ones that are left. */
export const READING_STEPS = 2;

/** What the guide says now. `page` counts the reading steps that are done. */
export function guide(r: Round, page: number): Step {
  const { S, fixed } = momentOf(r);
  if (fixed) return { say: null, more: 'Now see what each move cost you.' };
  // Every pin is the best move from here, whatever the player did before.
  const best = makeSolver(r.c).best(S);
  if (r.moves.length > 0)
    return {
      say: null,
      more: meaning(r) || 'The pin is on the fastest next move.',
      point: best,
      pin: 'Tap this',
    };
  if (page === 0)
    return {
      say: `One of these ${plural(count(S), 'part')} is broken.`,
      more: 'We do not know which one, so they are all suspects. Suspects are orange.',
      next: true,
    };
  if (page < READING_STEPS) return readTheLabel(r);
  const test = best.kind === 'test' ? r.c.tests[best.i] : undefined;
  return {
    say: `Run this check: ${test?.name ?? ''}`,
    more: `It costs ${minutes(test?.min ?? 0)}. Good or bad, the answer clears some parts.`,
    point: best,
    pin: 'Tap this',
  };
}

/** Explain the marks and the minutes, on the part that takes longest to fix. */
function readTheLabel({ c }: Round): Step {
  const slowest = Math.max(...c.parts.map((p) => p.swapMin));
  const i = c.parts.findIndex((p) => p.swapMin === slowest);
  const { name = '', prior = 0 } = c.parts[i] ?? {};
  return {
    say: `${name}: ${plural(prior, 'mark')}, and ${minutes(slowest)} to fix.`,
    more: 'Marks count past failures: more marks, more likely. Every minute counts against you.',
    point: { kind: 'swap', i },
    pin: 'Look here',
    next: true,
  };
}
