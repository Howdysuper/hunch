/** meaning.test.ts: the line under the reading never says something the hidden fault proves wrong. */
import { describe, expect, it } from 'vitest';
import { buildCase } from '../../src/builder/buildCase';
import { playable, READY_CASES } from '../../src/cases';
import { coffee } from '../../src/cases/coffee';
import { robot } from '../../src/cases/robot';
import { makeSolver } from '../../src/engine/solver';
import type { Action } from '../../src/engine/types';
import { meaning } from '../../src/game/meaning';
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

  it('claims only what the check could see', () => {
    const c = buildCase(coffee, 'x');
    const cord = c.tests.findIndex((t) => c.parts[t.at]?.name === 'Cord');
    const i = c.parts.findIndex((p) => p.name === 'Cord');
    expect(meaning(round([{ kind: 'test', i: cord }], coffee, 0))).toMatch(
      /^Cord is fine\. Cleared: Cord\./,
    );
    expect(meaning(round([{ kind: 'test', i: cord }], coffee, i))).toMatch(
      /^The trouble is at Cord\./,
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
