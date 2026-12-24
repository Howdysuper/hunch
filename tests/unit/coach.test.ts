/** coach.test.ts: the coach and Wren only say what the solver can prove. */
import { describe, expect, it } from 'vitest';
import { playable, READY_CASES } from '../../src/cases';
import { step } from '../../src/engine/grade';
import { count, makeSolver } from '../../src/engine/solver';
import type { Action } from '../../src/engine/types';
import { coach } from '../../src/game/coach';
import { DEMO_ROUND, planDemo, startDemo } from '../../src/game/demo';
import { totalMinutes } from '../../src/game/review';
import { chooseFault, randomFrom } from '../../src/game/rng';
import { momentOf, type Round } from '../../src/game/round';
import { minutes } from '../../src/game/words';

const machines = READY_CASES.map((r) => playable(r));
const roundOf = (c: Round['c'], number: number): Round => ({
  c,
  source: { kind: 'ready', id: c.id },
  number,
  fault: chooseFault(c, number),
  opening: [],
  moves: [],
});
const demo = (): Round => ({ ...roundOf(startDemo().c, DEMO_ROUND), demo: true });
const check = (i: number): Action => ({ kind: 'test', i });
const replace = (i: number): Action => ({ kind: 'swap', i });

/** Play random moves on every machine, and look at each one. */
function everyMove(look: (c: Round['c'], S: number, move: Action, after: number) => void): void {
  const random = randomFrom(11);
  for (const c of machines)
    for (let game = 0; game < 25; game++) {
      const fault = chooseFault(c, game);
      const all = [...c.tests.map((_, i) => check(i)), ...c.parts.map((_, i) => replace(i))];
      for (let S = c.start, k = 0; S && k < 10; k++) {
        const move = all[Math.floor(random() * all.length)];
        if (!move) return;
        const after = step(c, S, move, fault);
        look(c, S, move, after);
        S = after;
      }
    }
}

describe('coach', () => {
  it('names a move that is faster on average, unless yours was the best', () => {
    everyMove((c, S, move, after) => {
      const { grade, lost, yours, better } = coach(c, S, move, after);
      if (!better) {
        expect(lost).toBeLessThan(1e-6);
        expect(grade).toBe('best');
        return;
      }
      expect(better.action).toEqual(makeSolver(c).best(S));
      expect(yours.total - better.total).toBeCloseTo(lost, 6);
      expect(better.total).toBeLessThan(yours.total);
    });
  });

  it('shows every way a move can turn out, and what happened is one of them', () => {
    everyMove((c, S, move, after) => {
      const { yours, better } = coach(c, S, move, after);
      for (const lane of better ? [yours, better] : [yours])
        expect(lane.outcomes.reduce((sum, o) => sum + o.chance, 0)).toBeCloseTo(1, 9);
      expect(yours.outcomes.map((o) => o.left)).toContain(count(after));
    });
  });

  it('gives a reason that names the better move and its minutes', () => {
    everyMove((c, S, move, after) => {
      const { why, better } = coach(c, S, move, after);
      expect(why).toMatch(/^[A-Z“].+\.$/);
      expect(why).not.toMatch(/undefined|NaN|“”/);
      if (better) expect(why).toContain(minutes(better.minutes));
    });
  });

  it('says that a lucky guess was still a guess', () => {
    const { c, fault } = demo(); // the motor cable, with 4 of the 18 marks
    const lucky = coach(c, c.start, replace(fault), 0);
    expect(lucky.title).toBe('It worked, but it was a gamble.');
    expect(lucky.why).toMatch(/^Lucky! Motor cable was the fault, but it had only a 22% chance/);
    expect(lucky.better?.name).toBe('“Is the hub light on?”');
  });
});

describe('Wren', () => {
  it('plays perfectly on every machine, and every number she says is right', () => {
    for (const c of machines)
      for (let number = 0; number < 30; number++) {
        const r = roundOf(c, number);
        const solver = makeSolver(c);
        for (const { say, at, press } of planDemo(r)) {
          expect(say).not.toMatch(/undefined|NaN|“”/);
          const { S } = momentOf(r);
          const [, odds] = /(\d+)% chance/.exec(say) ?? [];
          if (odds && at) {
            const share = (c.parts[at.i]?.prior ?? 0) / solver.weight(S);
            expect(Number(odds)).toBe(Math.round(100 * share));
          }
          const [, sure] = /clears at least (\d+) suspect/.exec(say) ?? [];
          if (sure && at) {
            const bad = count(S & (c.tests[at.i]?.failMask ?? 0));
            expect(Number(sure)).toBe(Math.min(bad, count(S) - bad));
          }
          const [, cleared] = /clears (\d+) suspect/.exec(say) ?? [];
          if (cleared) {
            const before = momentOf(r, r.moves.length - 1).S;
            expect(Number(cleared)).toBe(count(before) - count(S));
          }
          if (!press || !at) continue;
          expect(at).toEqual(solver.best(S));
          r.moves.push(at);
        }
        expect(momentOf(r).fixed).toBe(true);
      }
  });

  it('shows a tempting guess, two checks and one repair in "Show me how"', () => {
    const beats = planDemo(demo());
    const moves = beats.flatMap((b) => (b.press && b.at ? [b.at] : []));
    expect(moves.map((a) => a.kind)).toEqual(['test', 'test', 'swap']);
    expect(beats[1]?.at).toEqual(replace(0)); // her gut says "battery", but she does not press it
    expect(beats[1]?.press).toBeUndefined();
    const total = totalMinutes(startDemo().c, moves);
    expect(beats.at(-2)?.say).toBe(`Yes! It was Motor cable. Fixed in ${minutes(total)}.`);
  });
});
