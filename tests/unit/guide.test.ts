/** guide.test.ts: the guide never says something that the hidden fault proves wrong. */
import { describe, expect, it } from 'vitest';
import { buildCase } from '../../src/builder/buildCase';
import { playable, READY_CASES } from '../../src/cases';
import { coffee } from '../../src/cases/coffee';
import { robot } from '../../src/cases/robot';
import { makeSolver } from '../../src/engine/solver';
import type { Action } from '../../src/engine/types';
import { guide, meaning, READING_STEPS, startGuided } from '../../src/game/guide';
import { reviewRound } from '../../src/game/review';
import { chooseFault, randomFrom } from '../../src/game/rng';
import { momentOf, type Round } from '../../src/game/round';

const round = (moves: Action[], drawing = robot, fault = 4): Round => ({
  c: buildCase(drawing, 'x'),
  source: { kind: 'ready', id: 'x' },
  number: 1,
  fault,
  opening: [],
  moves,
});

const guided = (moves: Action[] = []): Round => {
  const { c, source, number } = startGuided();
  return { c, source, number, fault: chooseFault(c, number), opening: [], moves, guided: true };
};

describe('meaning', () => {
  it('says why a check cleared parts', () => {
    const good = meaning(round([{ kind: 'test', i: 3 }]));
    expect(good).toMatch(/^Everything up to .+ works\. Cleared: .+, .+, .+, .+\.$/);
    const bad = meaning(round([{ kind: 'test', i: 3 }], robot, 1));
    expect(bad).toMatch(/^The trouble is at .+ or before it\. Cleared: .+, .+, .+\.$/);
  });

  it('says nothing about a check that cleared nothing', () => {
    const twice = round([
      { kind: 'test', i: 3 },
      { kind: 'test', i: 3 },
    ]);
    expect(meaning(twice)).toBe('');
  });

  it('does not call a part beside the line a suspect', () => {
    const c = buildCase(coffee, 'x');
    const beside = c.tests.findIndex((t) => !((c.start >> t.at) & 1));
    expect(meaning(round([{ kind: 'test', i: beside }], coffee, 0))).toMatch(
      /^The trouble is before /,
    );
  });

  it('never clears the broken part, and always says what to do with the last suspect', () => {
    const random = randomFrom(7);
    for (const ready of READY_CASES)
      for (let game = 0; game < 40; game++) {
        const c = playable(ready);
        const r: Round = { ...round([]), c, fault: chooseFault(c, game) };
        while (!momentOf(r).fixed && r.moves.length < 12) {
          const moves = makeSolver(c).actions(momentOf(r).S);
          const move = moves[Math.floor(random() * moves.length)];
          if (!move) break;
          r.moves.push(move);
          const now = momentOf(r);
          const said = meaning(r);
          const cleared = /Cleared: (.+?)\./.exec(said)?.[1]?.split(', ') ?? [];
          expect(cleared).not.toContain(c.parts[r.fault]?.name);
          for (const name of cleared)
            expect(now.parts[c.parts.findIndex((p) => p.name === name)]).toBe('cleared');
          const left = now.parts.filter((p) => p === 'suspect').length;
          expect(said.includes(`One suspect left: ${c.parts[r.fault]?.name ?? ''}.`)).toBe(
            left === 1,
          );
        }
      }
  });
});

describe('the round with help', () => {
  it('hides the fault in the bulb, so that one check clears the other two parts', () => {
    expect(guided().c.parts[guided().fault]?.name).toBe('Bulb');
    const first = guide(guided(), READING_STEPS).point;
    expect(first?.kind).toBe('test');
    expect(momentOf(guided(first ? [first] : [])).parts).toEqual(['cleared', 'cleared', 'suspect']);
  });

  it('is perfect play for someone who follows every pin', () => {
    const r = guided();
    while (!momentOf(r).fixed) {
      const { point } = guide(r, READING_STEPS);
      if (!point) throw new Error('The guide did not point at anything.');
      r.moves.push(point);
    }
    expect(r.moves).toHaveLength(2);
    expect(reviewRound(r.c, r.fault, r.moves).score).toBe(100);
  });

  it('still helps someone who ignores the pin', () => {
    const lost = guided([{ kind: 'swap', i: 1 }]);
    const step = guide(lost, 0);
    expect(step.next).toBeFalsy();
    expect(step.point).toEqual(makeSolver(lost.c).best(momentOf(lost).S));
  });
});
