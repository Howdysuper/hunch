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
import { minutes, percent } from './words';

export interface Explained {
  text: string;
  /** The move this sentence tells you to make instead, or null. */
  recommends: Action | null;
}

interface Position {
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

const timeOf = (c: Case, a: Action): number =>
  (a.kind === 'test' ? c.tests[a.i]?.min : c.parts[a.i]?.swapMin) ?? 0;

const chanceOf = ({ c, solver, S }: Position, i: number): number =>
  has(S, i) ? (c.parts[i]?.prior ?? 0) / solver.weight(S) : 0;

/** "33% chance (6 of the 18 marks left)": the number, and where it comes from. */
function oddsOf(p: Position, i: number): string {
  const marks = has(p.S, i) ? (p.c.parts[i]?.prior ?? 0) : 0;
  return `${percent(chanceOf(p, i))} chance (${marks} of the ${p.solver.weight(p.S)} marks left)`;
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
    const quick = `At ${minutes(timeOf(c, action))} and a ${oddsOf(p, action.i)}, fixing it beat any check here.`;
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

/** The best move, its cost, and how much sooner it ends the job. */
function better(p: Position): string {
  const { c, best, lost } = p;
  const time = minutes(timeOf(c, best));
  const sooner = `you finish ${minutes(lost)} sooner on average, counting the time it takes`;
  if (best.kind === 'test') return `Start with ${moveName(c, best)} (${time}) and ${sooner}.`;
  return `“${moveName(c, best)}” takes ${time} and has a ${oddsOf(p, best.i)}. Do it first and ${sooner}.`;
}

function whyWeak(p: Position): string {
  const { c, S, action, best } = p;
  if (sameSplit(c, S, action, best))
    return `It tells you the same thing as ${moveName(c, best)}, but takes ${minutes(timeOf(c, action))} instead of ${minutes(timeOf(c, best))}.`;
  if (action.kind === 'test') return better(p);
  const name = c.parts[action.i]?.name ?? '';
  const odds = oddsOf(p, action.i);
  // Better than even is a fair bet, not luck. It was still slower than checking first.
  const right =
    chanceOf(p, action.i) < 0.5
      ? `Lucky! ${name} was the fault, but it had only a ${odds}.`
      : `Right, and it had a ${odds}. It still was not the fastest move on average.`;
  const start = p.fixed ? right : `${name} had a ${odds}.`;
  return `${start} ${better(p)}`;
}

/** The reason for one move. */
export function explain(p: Position): Explained {
  if (p.tag === 'none') return { text: whyBest(p), recommends: null };
  if (p.tag === 'already-knew') return { text: whyAlreadyKnown(p), recommends: null };
  if (p.tag === 'ruled-out-part') {
    const name = p.c.parts[p.action.i]?.name ?? '';
    const time = minutes(timeOf(p.c, p.action));
    return {
      text: `${name} was already cleared, so ${time} went to a part that was working.`,
      recommends: null,
    };
  }
  return { text: whyWeak(p), recommends: p.best };
}
