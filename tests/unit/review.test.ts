/** review.test.ts: the review never says anything the engine disagrees with. */
import { describe, expect, it } from 'vitest';
import { buildCase } from '../../src/builder/buildCase';
import { playable, READY_CASES } from '../../src/cases';
import { robot as robotDrawing } from '../../src/cases/robot';
import { makeSolver } from '../../src/engine/solver';
import type { Action, Case } from '../../src/engine/types';
import { moveName } from '../../src/game/explain';
import { recentHabits, weakestHabit } from '../../src/game/habits';
import { reviewRound, whereTimeWent } from '../../src/game/review';
import { chooseFault, randomFrom } from '../../src/game/rng';
import { minutes, percent, plural } from '../../src/game/words';
import { anyMove, randomCase } from './helpers';

const robot = buildCase(robotDrawing, 'robot');
const t = (i: number): Action => ({ kind: 'test', i });
const swap = (i: number): Action => ({ kind: 'swap', i });

/** Random moves until the machine is fixed. */
function randomGame(c: Case, seed: number): { fault: number; moves: Action[] } {
  const rnd = randomFrom(seed * 31 + 5);
  const fault = chooseFault(c, seed);
  const moves: Action[] = [];
  for (let guard = 0; guard < 500; guard++) {
    const a = anyMove(c, rnd);
    moves.push(a);
    if (a.kind === 'swap' && a.i === fault) return { fault, moves };
  }
  return { fault, moves: [...moves, swap(fault)] };
}

describe('the example game in Section 6', () => {
  const r = reviewRound(robot, 4, [swap(0), t(0), t(3), swap(5), t(4), swap(4)]);

  it('has the totals from the brief', () => {
    expect(r.yourMinutes).toBe(29);
    expect(r.perfectMinutes).toBe(7);
    expect(r.score).toBe(39);
    expect(r.worst).toBe(3);
    expect(r.topHabit).toBe('swapped-too-early');
    expect(r.habits['swapped-too-early']).toBeCloseTo(13.4, 1);
    expect(r.totalLost).toBeCloseTo(17.4, 1);
  });

  it('spots a check that gives the same answer more slowly', () => {
    expect(r.moves[4]?.text).toBe(
      'It tells you the same thing as “Does the motor shaft spin?”, but takes 3 min instead of 1 min.',
    );
  });

  it('says so when a guess was lucky, and still shows the better move', () => {
    const lucky = reviewRound(robot, 0, [swap(0)]);
    expect(lucky.moves[0]?.text).toContain(
      'Lucky! Battery was the fault, but it had only a 33% chance (6 of the 18 marks left)',
    );
    expect(lucky.moves[0]?.text).toContain('“Is the hub light on?”');
    expect(lucky.score).toBeLessThan(100);
  });
});

describe('your time against the best plan', () => {
  it('splits the gap into choices and luck, and the two add up', () => {
    const r = reviewRound(robot, 4, [swap(0), t(0), t(3), swap(5), t(4), swap(4)]);
    expect(whereTimeWent(r)).toBe(
      'You took 22 min more than the best plan. Your choices cost 17.4 min of that. The other 4.6 min was luck: with this fault, the best plan happened to get there sooner than it usually does.',
    );
  });

  it('says when luck helped, and when there is nothing to explain', () => {
    expect(whereTimeWent(reviewRound(robot, 0, [swap(0)]))).toContain('thanks to luck');
    const perfect = reviewRound(robot, 4, reviewRound(robot, 4, [swap(4)]).perfect);
    expect(whereTimeWent(perfect)).toBe('You took the same time as the best plan.');
  });
});

/** Check one reviewed game, sentence by sentence, against a fresh solver. */
function auditGame(c: Case, seed: number): number {
  const { fault, moves } = randomGame(c, seed);
  const solver = makeSolver(c);
  const review = reviewRound(c, fault, moves);
  for (const m of review.moves) {
    const cost = solver.Q(m.before, m.action);
    if (m.recommends) {
      expect(solver.Q(m.before, m.recommends)).toBeLessThanOrEqual(cost + 1e-9);
      expect(m.text).toContain(moveName(c, m.recommends).replace(/[“”]/g, ''));
      const time =
        m.recommends.kind === 'test'
          ? c.tests[m.recommends.i]?.min
          : c.parts[m.recommends.i]?.swapMin;
      expect(m.text).toContain(minutes(time ?? -1));
      if (m.text.includes('sooner'))
        expect(m.text).toContain(`${minutes(cost - solver.V(m.before))} sooner on average`);
    } else if (m.grade !== 'best') {
      expect(m.grade).toBe('wasted');
      expect(m.text).toContain(minutes(m.minutes));
    }
    if (m.tag === 'swapped-too-early') {
      const p = c.parts[m.action.i]?.prior ?? 0;
      expect(m.text).toContain(percent(p / solver.weight(m.before)));
    }
  }
  expect(review.moves.at(-1)?.after).toBe(0);
  return review.moves.length;
}

describe('every sentence', () => {
  it('matches the engine on 200 random games', () => {
    let sentences = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const ready = READY_CASES[seed % READY_CASES.length];
      const c = seed % 2 && ready ? playable(ready) : randomCase(seed, 7);
      sentences += auditGame(c, seed);
    }
    expect(sentences).toBeGreaterThan(1000);
  });
});

describe('habits', () => {
  it('looks at the last 20 moves only', () => {
    const old = Array.from({ length: 5 }, () => ({ tag: 'weak-split' as const, lost: 50 }));
    const recent = Array.from({ length: 20 }, () => ({ tag: 'already-knew' as const, lost: 1 }));
    expect(recentHabits([...old, ...recent])['weak-split']).toBe(0);
    expect(weakestHabit([...old, ...recent])).toBe('already-knew');
    expect(weakestHabit([{ tag: 'none', lost: 0 }])).toBeNull();
  });
});

describe('words', () => {
  it('formats numbers the same way everywhere', () => {
    expect([minutes(5), minutes(1.04), minutes(0.02), minutes(0)]).toEqual([
      '5 min',
      '1.0 min',
      'less than 0.1 min',
      '0 min',
    ]);
    expect([plural(1, 'suspect'), plural(4, 'suspect'), percent(1 / 3)]).toEqual([
      '1 suspect',
      '4 suspects',
      '33%',
    ]);
  });
});
