/**
 * explain.ts
 * What it does: writes the one-sentence reason shown under each move in the review.
 * Why it exists: "Miss" teaches nothing. A reason built from the real names and numbers in
 * that position does. No sentence here is fixed text for a grade.
 *
 * Tests compare these sentences with the engine on 200 random games, and fail if one ever
 * recommends a move that is worse than the one played.
 */
import type { Action, Case, Habit } from '../engine/types';
import { count, has, type Solver } from '../engine/solver';
import { chanceOf, minutes, plural } from './words';

export interface Explained {
  text: string;
  /** The move this sentence tells you to make instead, or null. */
  recommends: Action | null;
}

export interface Position {
  c: Case;
  solver: Solver;
  S: number;
  action: Action;
  best: Action;
  lost: number;
  tag: Habit | 'none';
  /** Did this very move fix the machine? */
  fixed: boolean;
}

/** What to call a move in a sentence. */
export function moveName(c: Case, a: Action): string {
  if (a.kind === 'test') return `“${c.tests[a.i]?.name ?? ''}”`;
  const part = c.parts[a.i];
  return part?.fix ?? `Replace ${part?.name ?? ''}`;
}

export const timeOf = (c: Case, a: Action): number =>
  (a.kind === 'test' ? c.tests[a.i]?.min : c.parts[a.i]?.swapMin) ?? 0;

export const oddsFor = ({ c, solver, S }: Position, i: number): number =>
  has(S, i) ? (c.parts[i]?.prior ?? 0) / solver.weight(S) : 0;

/** "a 33% chance (6 of the 18 marks left)": the number, and where it comes from. */
function oddsOf(p: Position, i: number): string {
  const marks = has(p.S, i) ? (p.c.parts[i]?.prior ?? 0) : 0;
  return `${chanceOf(oddsFor(p, i))} (${marks} of the ${p.solver.weight(p.S)} marks left)`;
}

/** Do two checks sort these suspects into the same two groups? */
function sameSplit(c: Case, S: number, a: Action, b: Action): boolean {
  if (a.kind !== 'test' || b.kind !== 'test') return false;
  const x = S & (c.tests[a.i]?.failMask ?? 0);
  const y = S & (c.tests[b.i]?.failMask ?? 0);
  return x === y || x === (S & ~y);
}

function whyBest(p: Position): string {
  const { c, S, action } = p;
  if (action.kind === 'swap') {
    if (count(S) === 1) return 'It was the only suspect left.';
    const quick = `At ${minutes(timeOf(c, action))} and ${oddsOf(p, action.i)}, fixing it beat any check here.`;
    return p.fixed ? quick : `${quick} It was not the fault this time, but it was the right call.`;
  }
  const bad = count(S & (c.tests[action.i]?.failMask ?? 0));
  const good = count(S) - bad;
  const left = bad === good ? `${bad}` : `${Math.min(bad, good)} or ${Math.max(bad, good)}`;
  return `Whatever it read, it would leave ${left} of ${count(S)} suspects. Nothing else here is faster on average.`;
}

function whyAlreadyKnown({ c, S, action }: Position): string {
  const covered = S & (c.tests[action.i]?.failMask ?? 0);
  const time = minutes(timeOf(c, action));
  return covered
    ? `You already knew this. Every suspect left would make it read bad, so ${time} told you nothing new.`
    : `You already knew this. Everything it covers was cleared, so ${time} told you nothing new.`;
}

/** The fewest suspects this check clears, whichever way it reads. */
const surelyClears = ({ c, S }: Position, i: number): number => {
  const bad = count(S & (c.tests[i]?.failMask ?? 0));
  return Math.min(bad, count(S) - bad);
};

/** What the better move offers, in one sentence. */
function offer(p: Position): string {
  const { c, best } = p;
  const time = minutes(timeOf(c, best));
  if (best.kind === 'swap')
    return `“${moveName(c, best)}” takes ${time} and has ${oddsOf(p, best.i)}.`;
  const sure = plural(surelyClears(p, best.i), 'part');
  return `${moveName(c, best)} takes ${time} and clears at least ${sure}, good or bad.`;
}

/** Two checks: the difference is how many suspects can be left, or the minutes, or both. */
function checkAgainstCheck({ c, S, action, best }: Position): string {
  const most = (a: Action): number => {
    const bad = count(S & (c.tests[a.i]?.failMask ?? 0));
    return Math.max(bad, count(S) - bad);
  };
  const [yours, theirs] = [most(action), most(best)];
  const [slow, quick] = [timeOf(c, action), timeOf(c, best)];
  const name = moveName(c, best);
  if (theirs < yours)
    return `Yours could leave ${yours} suspects. ${name} never leaves more than ${theirs}, and it takes ${minutes(quick)}.`;
  if (quick < slow)
    return theirs === yours
      ? `Both could leave ${yours} suspects, but yours takes ${minutes(slow)} and ${name} takes ${minutes(quick)}.`
      : `Yours splits the suspects more evenly, but it takes ${minutes(slow)}. ${name} takes ${minutes(quick)}, and here speed wins.`;
  return `${name} takes ${minutes(quick)} and leaves suspects that are quicker to sort out, once you count their marks and minutes.`;
}

/** Why your move was not as good as the best one. It names the better move and its minutes. */
export function whyNot(p: Position): string {
  const { c, S, action, best } = p;
  const time = minutes(timeOf(c, action));
  if (sameSplit(c, S, action, best))
    return `It tells you the same thing as ${moveName(c, best)}, but takes ${time} instead of ${minutes(timeOf(c, best))}.`;
  if (p.tag === 'already-knew') return `${whyAlreadyKnown(p)} ${offer(p)}`;
  const name = c.parts[action.i]?.name ?? '';
  if (p.tag === 'ruled-out-part')
    return `${name} was already cleared, so ${time} went to a part that works. ${offer(p)}`;
  if (action.kind === 'test')
    return best.kind === 'test'
      ? checkAgainstCheck(p)
      : `${offer(p)} At that price, trying it beats one more check.`;
  const odds = oddsOf(p, action.i);
  if (!p.fixed) return `${name} had ${odds}. A wrong guess clears 1 part for ${time}. ${offer(p)}`;
  // Better than even is a fair bet, not luck. It was still slower on average.
  const start =
    oddsFor(p, action.i) < 0.5
      ? `Lucky! ${name} was the fault, but it had only ${odds}.`
      : `Right, and it had ${odds}. It still was not the fastest move on average.`;
  return `${start} ${offer(p)}`;
}

/** The reason for one move. */
export function explain(p: Position): Explained {
  if (p.tag === 'none') return { text: whyBest(p), recommends: null };
  // Two checks that tell you the same thing: the minutes are already in the sentence.
  const same = sameSplit(p.c, p.S, p.action, p.best);
  const sooner = same ? '' : ` That way you finish ${minutes(p.lost)} sooner on average.`;
  return {
    text: `${whyNot(p)}${sooner}`,
    recommends: p.best,
  };
}
