/** classMode.test.ts: results survive the trip, bad ones are refused, and CSV is safe. */
import { describe, expect, it } from 'vitest';
import { pack, unpack } from '../../src/builder/share';
import { playable, READY_CASES } from '../../src/cases';
import {
  cleanNickname,
  makeResult,
  newClassCode,
  packAssignment,
  parseAssignment,
  parseResult,
} from '../../src/data/classCodes';
import { csvCell, resultsCsv } from '../../src/data/csv';
import { reviewRound } from '../../src/game/review';
import { jobs } from '../../src/worker/jobs';

const flashlight = READY_CASES[0];
if (!flashlight) throw new Error('no cases');
const c = playable(flashlight);
const review = reviewRound(c, 0, [
  { kind: 'swap', i: 1 },
  { kind: 'swap', i: 0 },
]);

describe('class mode', () => {
  it('sends a case out and a result back', () => {
    const code = newClassCode();
    const sent = { code, drawing: flashlight.drawing };
    expect(parseAssignment(packAssignment(sent))).toEqual({ ok: true, value: sent });
    expect(packAssignment(sent).length).toBeLessThan(80);
    const own = { code, drawing: { ...flashlight.drawing, title: 'Mine' } };
    expect(parseAssignment(packAssignment(own))).toEqual({ ok: true, value: own });
    const result = makeResult(code, 'blue fox', c.title, review);
    expect(parseResult(unpack(pack(result)))).toEqual({ ok: true, value: result });
    expect(result.habits[0]).toBeGreaterThan(0);
  });

  it('refuses anything damaged', () => {
    const good = makeResult('ABCDE', 'fox', 'Case', review);
    for (const change of [
      { score: 101 },
      { score: '90' },
      { habits: [1, 2] },
      { habits: [1, 2, 3, null] },
      { code: 'x' },
      { id: '../../' },
      { nickname: '<>' },
      { minutes: -1 },
      { at: Infinity },
    ])
      expect(parseResult({ ...good, ...change }).ok, JSON.stringify(change)).toBe(false);
    for (const x of [null, 5, [], {}]) expect(parseResult(x).ok).toBe(false);
    expect(parseAssignment('junk').ok).toBe(false);
  });

  it('keeps nicknames short and plain', () => {
    expect(cleanNickname('  <b>Blue-Fox 7</b> and friends ')).toBe('bBlue-Fox 7b');
  });

  it('writes a spreadsheet that cannot run formulas', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    const csv = resultsCsv([makeResult('ABCDE', 'fox', 'Case', review)]);
    expect(csv.split('\r\n')).toHaveLength(3);
    expect(csv).toContain('ABCDE,fox,Case,');
  });
});

describe('studying a case', () => {
  it('reports the same value the review uses', () => {
    const study = jobs.study(c);
    expect(study.value).toBeCloseTo(review.startValue, 9);
    expect(study.bestFirstName).toBe('“Does power reach the bulb?”');
    expect(study.lookAlikes).toEqual([]);
  });
});
