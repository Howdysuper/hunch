/** call.test.ts: the questions in "Call it" always have an answer, and the reasons are true. */
import { describe, expect, it } from 'vitest';
import { count, has } from '../../src/engine/solver';
import { CALLS, makeCalls, missed } from '../../src/game/call';
import { momentOf } from '../../src/game/round';

const SEEDS = Array.from({ length: 200 }, (_, k) => 1000 + k);

describe('Call it', () => {
  it('asks five questions, and each check rules out at least one part', () => {
    for (const seed of SEEDS) {
      const calls = makeCalls(seed);
      expect(calls).toHaveLength(CALLS);
      for (const { before, after, round } of calls) {
        expect(count(after)).toBeLessThan(count(before));
        expect(has(after, round.fault)).toBe(true);
        expect(momentOf(round).S).toBe(after);
      }
    }
  });

  it('gives the same five for the same number', () => {
    expect(makeCalls(1234)).toEqual(makeCalls(1234));
  });

  it('finds nothing wrong with the right answer', () => {
    for (const call of SEEDS.flatMap(makeCalls)) expect(missed(call, call.after)).toEqual([]);
  });

  it('names every part that was crossed off or kept by mistake, with a true reason', () => {
    for (const call of SEEDS.flatMap(makeCalls)) {
      const { round, test, bad, before, after } = call;
      const found = missed(call, before & ~after); // exactly the wrong way around
      expect(found).toHaveLength(count(before));
      for (const { name, why } of found) {
        const i = round.c.parts.findIndex((p) => p.name === name);
        const wouldReadBad = has(round.c.tests[test]?.failMask ?? 0, i);
        expect(why).toContain(`would read ${wouldReadBad ? 'bad' : 'good'}`);
        expect(why.includes('still a suspect')).toBe(wouldReadBad === bad);
      }
    }
  });
});
