/**
 * call.ts
 * What it does: makes the questions for "Call it". A check has just read good or bad, and the
 * player says which parts that rules out.
 * Why it exists: in a round, Hunch crosses the parts off for you. That is helpful, but it means you
 * can win without ever doing the thinking yourself. Here you do it first, and then Hunch does.
 */
import { playable, READY_CASES } from '../cases';
import { readsBad, step } from '../engine/grade';
import { count, has } from '../engine/solver';
import type { Action } from '../engine/types';
import { chooseFault, randomFrom } from './rng';
import type { Round } from './round';

/** Questions in one go. */
export const CALLS = 5;

export interface Call {
  /** A round that stops right after the check. */
  round: Round;
  /** The check that was just run. */
  test: number;
  bad: boolean;
  /** The suspects before the check, and after it. The difference is the answer. */
  before: number;
  after: number;
}

/** A part the player got wrong, and why. */
export interface Miss {
  name: string;
  why: string;
}

/** Five questions from five machines, from easy to hard. The same seed gives the same five. */
export function makeCalls(seed: number): Call[] {
  const next = randomFrom(seed);
  const skip = Math.floor(next() * (READY_CASES.length - CALLS + 1));
  return READY_CASES.slice(skip, skip + CALLS).map((ready, k) => {
    const c = playable(ready);
    const fault = chooseFault(c, Math.floor(next() * 1e6));
    let S = c.start;
    /** A check that would clear something, but not everything we want to ask about. */
    const pick = (): number => {
      const useful = c.tests
        .map((_, i) => i)
        .filter((i) => count(step(c, S, { kind: 'test', i }, fault)) < count(S));
      return useful[Math.floor(next() * useful.length)] ?? 0;
    };
    const opening: Action[] = [];
    // The later machines start with one check already done, so there is more to keep in mind.
    if (k >= 3) {
      const first: Action = { kind: 'test', i: pick() };
      const left = step(c, S, first, fault);
      if (count(left) >= 3) {
        opening.push(first);
        S = left;
      }
    }
    const test = pick();
    const move: Action = { kind: 'test', i: test };
    return {
      round: {
        c,
        source: { kind: 'ready', id: ready.id },
        number: seed,
        fault,
        opening,
        moves: [move],
      },
      test,
      bad: readsBad(c, test, fault),
      before: S,
      after: step(c, S, move, fault),
    };
  });
}

/**
 * What the player got wrong. `kept` is the suspects they left. The reason is always the same
 * question, and it works on any machine: "If this part were broken, what would the check read?"
 */
export function missed(call: Call, kept: number): Miss[] {
  const { round, bad, before, after } = call;
  const read = bad ? 'bad' : 'good';
  return round.c.parts.flatMap(({ name }, i) => {
    if (!has(before, i) || has(kept, i) === has(after, i)) return [];
    const why = has(after, i)
      ? `If it were broken, this check would read ${read} too. So it is still a suspect.`
      : `If it were broken, this check would read ${bad ? 'good' : 'bad'}. It read ${read}, so it is cleared.`;
    return [{ name, why }];
  });
}
