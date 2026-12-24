/**
 * demo.ts
 * What it does: writes what Wren thinks while she finds a fault, one thought at a time.
 * Why it exists: rules tell you what the buttons do. Watching someone think shows you how to use
 * them: she feels like guessing, works out the odds, and checks first.
 *
 * Wren is not a chatbot and not a recording. Her moves come from the solver that grades you, and
 * her sentences are filled in with the names and numbers of the machine in front of her. So she
 * can think through any machine, even one that you built a minute ago.
 */
import type { Machine } from '../builder/buildCase';
import { count, has, makeSolver, type Solver } from '../engine/solver';
import type { Action } from '../engine/types';
import { timeOf } from './explain';
import { namesIn, proof } from './meaning';
import { totalMinutes } from './review';
import { momentOf, type Round } from './round';
import { startReady, type Start } from './sources';
import { chanceOf, minutes, plural } from './words';

/** What her face does. */
export type Mood = 'look' | 'think' | 'doubt' | 'idea' | 'happy' | 'oops';

/** One thought. If it is about a move, her hand goes there. */
export interface Beat {
  say: string;
  mood: Mood;
  at?: Action;
  /** Make the move at the end of this thought. */
  press?: boolean;
}

/** Round 1008 of the robot: a tempting guess, two quick checks, and one repair. */
export const DEMO_ROUND = 1008;

/** The round that "Show me how" plays. */
export const startDemo = (): Start & { number: number; demo: boolean } => ({
  ...startReady('robot'),
  number: DEMO_ROUND,
  demo: true,
});

/** ["A", "B", "C"] → "A, B or C". */
const either = (names: string[]): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} or ${names.at(-1) ?? ''}`;

/** The suspect with the most marks: what most people would replace first. */
function temptation(c: Machine, S: number): number {
  const suspects = c.parts.map((_, i) => i).filter((i) => has(S, i));
  return suspects.reduce((a, b) => ((c.parts[b]?.prior ?? 0) > (c.parts[a]?.prior ?? 0) ? b : a));
}

/** The gut feeling, and why she does not follow it. */
function resist(r: Round, S: number, solver: Solver): Beat[] {
  const i = temptation(r.c, S);
  const { name = '', prior = 0, swapMin = 0 } = r.c.parts[i] ?? {};
  const all = solver.weight(S);
  const only = prior / all < 0.5 ? 'only ' : '';
  return [
    {
      say: `Ooh, ${name}: ${plural(prior, 'mark')}. Each mark is a past failure, and nothing has more. My gut says: just fix it.`,
      mood: 'think',
      at: { kind: 'swap', i },
    },
    {
      say: `Hold on. That is ${only}${prior} of the ${all} marks, so ${chanceOf(prior / all)}. If I am wrong, ${minutes(swapMin)} are gone.`,
      mood: 'doubt',
    },
  ];
}

/** Thoughts before a check. */
function beforeCheck(r: Round, S: number, solver: Solver, at: Action): Beat[] {
  const test = r.c.tests[at.i];
  const n = count(S);
  const covers = count(S & (test?.failMask ?? 0));
  const sure = plural(Math.min(covers, n - covers), 'suspect');
  const ask = `“${test?.name ?? ''}”`;
  const time = minutes(timeOf(r.c, at));
  if (r.moves.length > 0)
    return [
      {
        say: n > 4 ? `Mhmm. ${n} suspects left.` : `Mhmm. So it is ${either(namesIn(r, S))}.`,
        mood: 'think',
      },
      {
        say: `Next check: ${ask} It takes ${time}, and good or bad, it clears at least ${sure}.`,
        mood: 'idea',
        at,
        press: true,
      },
    ];
  return [
    ...resist(r, S, solver),
    {
      say: `What can I check instead? ${ask} That takes ${time}, and look: it covers ${covers} of the ${n} suspects.`,
      mood: 'look',
      at,
    },
    {
      say: `So good or bad, it clears at least ${sure}. That beats guessing. Let’s check it.`,
      mood: 'idea',
      at,
      press: true,
    },
  ];
}

/** Thoughts before a repair. */
function beforeRepair(r: Round, S: number, solver: Solver, at: Action): Beat[] {
  const { name = '', prior = 0 } = r.c.parts[at.i] ?? {};
  if (count(S) === 1)
    return [
      {
        say: `Only ${name} is left, so it has to be that. No need to check it.`,
        mood: 'idea',
        at,
        press: true,
      },
    ];
  const all = solver.weight(S);
  const left = count(S) > 4 ? `${count(S)} suspects left` : `${either(namesIn(r, S))}`;
  return [
    {
      say: `Mhmm. ${left}? ${prior} of the ${all} marks are on ${name}. That is ${chanceOf(prior / all)}.`,
      mood: 'think',
      at,
    },
    {
      say: `It takes ${minutes(timeOf(r.c, at))}, and no check here is faster than just trying it. So now I fix it.`,
      mood: 'idea',
      at,
      press: true,
    },
  ];
}

/** What she says when she sees the answer. */
function after(r: Round): Beat {
  const last = r.moves.at(-1);
  const now = momentOf(r);
  const name = last?.kind === 'swap' ? (r.c.parts[last.i]?.name ?? '') : '';
  if (now.fixed)
    return {
      say: `Yes! It was ${name}. Fixed in ${minutes(totalMinutes(r.c, r.moves))}.`,
      mood: 'happy',
    };
  if (last?.kind === 'swap')
    return {
      say: `Not ${name}. It was still the best bet, and now it is off my list. ${plural(count(now.S), 'suspect')} left.`,
      mood: 'oops',
    };
  const test = r.c.tests[last?.i ?? 0];
  const reading = now.readings[last?.i ?? 0] === 'bad' ? test?.bad : test?.good;
  const found = proof(r);
  return {
    say: `“${reading ?? ''}.” ${found?.shows ?? ''} That clears ${plural(found?.cleared.length ?? 0, 'suspect')}.`,
    mood: (found?.cleared.length ?? 0) > 1 ? 'happy' : 'look',
  };
}

/** The last thing she says. It only claims what she did. */
function goodbye(r: Round): Beat {
  const checks = r.moves.filter((a) => a.kind === 'test');
  const repairs = r.moves.length - checks.length;
  const did =
    checks.length > 0 && repairs === 1
      ? `${minutes(totalMinutes(r.c, checks))} of checking, and I only replaced one part.`
      : 'Quick checks and likely parts first. That is the whole trick.';
  return { say: `${did} Now you try. If there was a faster move, I will show you.`, mood: 'happy' };
}

/** Everything Wren thinks and does, from the first look to the repair. */
export function planDemo(start: Round): Beat[] {
  const solver = makeSolver(start.c);
  let r: Round = { ...start, moves: [] };
  const beats: Beat[] = [
    {
      say: `Mhmm, let’s see. ${r.c.title}. ${plural(count(momentOf(r).S), 'part')} are orange, and one of them is to blame.`,
      mood: 'look',
    },
  ];
  while (!momentOf(r).fixed) {
    const { S } = momentOf(r);
    const move = solver.best(S);
    beats.push(...(move.kind === 'test' ? beforeCheck : beforeRepair)(r, S, solver, move));
    r = { ...r, moves: [...r.moves, move] };
    beats.push(after(r));
  }
  return [...beats, goodbye(r)];
}
