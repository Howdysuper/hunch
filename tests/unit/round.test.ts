/** round.test.ts: what the learner sees always matches the hidden fault. */
import { describe, expect, it } from 'vitest';
import { buildCase } from '../../src/builder/buildCase';
import { coffee } from '../../src/cases/coffee';
import { robot } from '../../src/cases/robot';
import { describeLast, momentOf, type Round } from '../../src/game/round';

const round = (moves: Round['moves'], drawing = robot, fault = 4): Round => ({
  c: buildCase(drawing, 'x'),
  source: { kind: 'ready', id: 'x' },
  number: 1,
  fault,
  opening: [],
  moves,
});

describe('momentOf', () => {
  it('clears the four parts before a hub light that is on', () => {
    const m = momentOf(round([{ kind: 'test', i: 3 }]));
    expect(m.parts).toEqual([
      'cleared',
      'cleared',
      'cleared',
      'cleared',
      'suspect',
      'suspect',
      'suspect',
    ]);
    expect(m.readings[3]).toBe('good');
    expect(m.fixed).toBe(false);
  });

  it('can go back to any earlier moment', () => {
    const r = round([
      { kind: 'test', i: 3 },
      { kind: 'swap', i: 5 },
      { kind: 'swap', i: 4 },
    ]);
    expect(momentOf(r, 0).parts.every((p) => p === 'suspect')).toBe(true);
    expect(momentOf(r, 2).parts[5]).toBe('replaced');
    expect(momentOf(r)).toMatchObject({ S: 0, fixed: true });
    expect(momentOf(r).parts[4]).toBe('fixed');
  });

  it('marks parts that cannot cause the complaint', () => {
    expect(momentOf(round([], coffee, 0)).parts[6]).toBe('aside');
  });
});

describe('describeLast', () => {
  it('says what was read and what it changed', () => {
    expect(describeLast(round([]))).toContain('Something here is broken');
    expect(describeLast(round([{ kind: 'test', i: 3 }]))).toBe('Light on. 7 suspects became 3.');
    expect(describeLast(round([{ kind: 'swap', i: 0 }]))).toBe(
      'Battery was not the fault. 7 suspects became 6.',
    );
    expect(describeLast(round([{ kind: 'swap', i: 4 }]))).toBe('Fixed. It was: Motor cable.');
  });
});
