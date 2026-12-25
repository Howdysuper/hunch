/** builder.test.ts: drawings become correct cases, and bad input never gets through. */
import { describe, expect, it } from 'vitest';
import { buildCase, type Drawing, type DrawnPart } from '../../src/builder/buildCase';
import { changePart, EMPTY_DRAFT, fromChain } from '../../src/builder/draft';
import { askAbout, guessFor } from '../../src/builder/guess';
import { parseDrawing } from '../../src/builder/parse';
import { quickChain } from '../../src/builder/quickChain';
import {
  fromFile,
  fromPacked,
  MAX_PACKED,
  pack,
  packedFromLink,
  toFile,
  unpack,
} from '../../src/builder/share';
import { findProblems, lookAlikes, MAX_MINUTES } from '../../src/builder/validate';
import { makeSolver } from '../../src/engine/solver';
import { randomFrom } from '../../src/game/rng';

const P = (
  name: string,
  fedBy: string | null,
  howOften: number,
  swapMin: number,
  checkMin: number | null,
): DrawnPart => ({ name, fedBy, howOften, swapMin, checkMin });

const drawing = (parts: DrawnPart[], deadPart: string): Drawing => ({
  title: 'Test',
  story: '',
  deadPart,
  wallPower: false,
  parts,
  source: 'Estimate',
});

/** The first drawing we planned. Its meter tests clear the whole line, unlike the ready case. */
const coffee = drawing(
  [
    P('Outlet', null, 3, 2, 1),
    P('Cord', 'Outlet', 2, 10, 3),
    P('Power switch', 'Cord', 3, 12, 2),
    P('Thermal fuse', 'Power switch', 4, 15, 3),
    P('Heater', 'Thermal fuse', 1, 25, 4),
    P('Hot plate', 'Heater', 1, 20, null),
    P('Clock light', 'Cord', 1, 15, 1),
  ],
  'Hot plate',
);

describe('buildCase', () => {
  it('finds the clock light trick in the coffee maker by itself', () => {
    const c = buildCase(coffee);
    const s = makeSolver(c);
    expect(s.V(c.start)).toBeCloseTo(16.36, 2);
    const best = s.best(c.start);
    expect(best.kind).toBe('test');
    expect(c.tests[best.i]?.name).toBe('Does the clock light come on?');
  });

  it('leaves out a check that could only read one way', () => {
    // The hot plate is what does not work, so checking it would cost time and say nothing.
    const d = { ...coffee, parts: coffee.parts.map((p) => ({ ...p, checkMin: p.checkMin ?? 5 })) };
    const c = buildCase(d);
    expect(c.tests.map((t) => t.name).join()).not.toContain('hot plate');
    for (const t of c.tests) {
      expect(c.start & t.failMask).not.toBe(0);
      expect(c.start & ~t.failMask).not.toBe(0);
    }
  });

  it('lets a check prove less than the whole path', () => {
    const only = (name: string, alsoProves?: string[]): string[] => {
      const parts = coffee.parts.map((p) => (p.name === name ? { ...p, alsoProves } : p));
      const c = buildCase({ ...coffee, parts });
      const t = c.tests.find((x) => c.parts[x.at]?.name === name);
      return c.parts.filter((_, i) => ((t?.failMask ?? 0) >> i) & 1).map((p) => p.name);
    };
    expect(only('Power switch')).toEqual(['Outlet', 'Cord', 'Power switch']);
    expect(only('Power switch', [])).toEqual(['Power switch']);
    expect(only('Power switch', ['Cord'])).toEqual(['Cord', 'Power switch']);
    // It cannot prove a part that does not feed it, or one that does not exist.
    expect(only('Power switch', ['Clock light', 'Ghost'])).toEqual(['Power switch']);
  });

  it('adds the safety line for wall power', () => {
    expect(buildCase({ ...coffee, wallPower: true }).safety).toContain('Unplug it first');
    expect(buildCase(coffee).safety).toBeUndefined();
  });
});

describe('first guesses', () => {
  it('gives different parts different numbers, so there is something to weigh', () => {
    const parts = quickChain('Outlet > Fuse > Motor > Fan belt > Fan');
    expect(new Set(parts.map((p) => `${p.howOften} ${p.swapMin}`)).size).toBeGreaterThan(3);
    expect(findProblems(drawing(parts, 'Fan'))).toEqual([]);
    expect(guessFor('Car battery').swapMin).toBeGreaterThan(guessFor('Battery').swapMin);
    expect(guessFor('Engine').swapMin).toBeLessThanOrEqual(MAX_MINUTES);
  });

  it('asks about what you would really see, and stays general when it cannot know', () => {
    const ask = (name: string): string => askAbout({ name });
    expect(ask('Timer switch')).toBe('Any power after the timer switch?');
    expect(ask('Garden hose')).toBe('Any flow after the garden hose?');
    expect(ask('Heater')).toBe('Does the heater get hot?');
    // No power runs in these, whatever the shape on the bench looks like.
    for (const name of ['Brake cable', 'Network switch', 'Gate valve', 'Hub'])
      expect(ask(name)).toMatch(/^Does it work as far as the /);
    expect(askAbout({ name: 'Fuse', alsoProves: [] })).toBe('Is the fuse good by itself?');
  });

  it('guesses again when a part is renamed, but never over a corrected number', () => {
    const draft = fromChain(EMPTY_DRAFT, 'Outlet > Thing > Lamp');
    const renamed = changePart(draft, 1, { name: 'Fuse' }).parts[1];
    expect(renamed).toMatchObject({ name: 'Fuse', ...guessFor('Fuse') });
    const corrected = changePart(draft, 1, { swapMin: 45 });
    expect(changePart(corrected, 1, { name: 'Fuse' }).parts[1]?.swapMin).toBe(45);
  });
});

describe('findProblems', () => {
  it('names the part where a drawing loops', () => {
    const loop = drawing([P('A', 'C', 1, 1, 1), P('B', 'A', 1, 1, 1), P('C', 'B', 1, 1, 1)], 'C');
    const [p] = findProblems(loop);
    expect(p?.field).toBe('fedBy');
    expect(p?.message).toMatch(/^[ABC] ends up feeding itself/);
  });

  it('puts each message next to the box that caused it', () => {
    const d = drawing([P('', null, 1, 0, 1), P('B', 'Ghost', 1, 1, -2), P('b', 'B', 1, 1, 1)], 'Z');
    const found = findProblems(d).map((p) => `${p.field}${p.part ?? ''}`);
    expect(found).toEqual(['name0', 'swapMin0', 'fedBy1', 'checkMin1', 'name2', 'deadPart']);
  });

  it('limits the size, and wants more than one suspect', () => {
    const many = quickChain(Array.from({ length: 20 }, (_, i) => `P${i}`).join('>'));
    expect(many).toHaveLength(12);
    const extra = [...many, P('Extra', null, 1, 1, 1)];
    expect(findProblems(drawing(extra, 'P1'))[0]?.message).toContain('12 parts at most');
    expect(findProblems(drawing(many.slice(0, 2), 'P1'))[0]?.message).toContain('at least 3');
    expect(findProblems(drawing(many.slice(0, 3), 'P0'))[0]?.message).toContain('only one suspect');
  });

  it('warns when no check can separate two suspects', () => {
    const d = drawing(
      [P('A', null, 1, 1, null), P('B', 'A', 1, 1, 1), P('C', 'B', 1, 1, null)],
      'C',
    );
    expect(lookAlikes(buildCase(d))).toEqual([['A', 'B']]);
  });
});

describe('quickChain', () => {
  it('connects each part to the one before it', () => {
    const parts = quickChain('Outlet > Cord →  Switch, Bulb > cord');
    expect(parts.map((p) => [p.name, p.fedBy])).toEqual([
      ['Outlet', null],
      ['Cord', 'Outlet'],
      ['Switch', 'Cord'],
      ['Bulb', 'Switch'],
    ]);
  });
});

describe('sharing', () => {
  it('survives a file, a link and back', () => {
    expect(fromFile(toFile(coffee))).toEqual({ ok: true, value: coffee });
    const link = `https://example.test/#/open?c=${pack(coffee)}`;
    expect(fromPacked(packedFromLink(link, 'c') ?? '')).toEqual({ ok: true, value: coffee });
    expect(packedFromLink('https://example.test/', 'c')).toBeNull();
  });

  it('fits a full 12-part case in one QR code', () => {
    const long = quickChain(
      Array.from({ length: 12 }, (_, i) => `A fairly long part name ${i}`).join('>'),
    );
    // A QR code at the lowest error level holds 2,953 characters.
    expect(pack(drawing(long, long[11]?.name ?? '')).length).toBeLessThan(2500);
  });

  it('never crashes on damaged files', () => {
    const text = toFile(coffee);
    const rnd = randomFrom(99);
    for (let i = 0; i < 500; i++) {
      const at = Math.floor(rnd() * text.length);
      const broken =
        text.slice(0, at) +
        String.fromCharCode(32 + Math.floor(rnd() * 90)) +
        text.slice(at + 1 + Math.floor(rnd() * 9));
      const r = fromFile(broken);
      if (r.ok) expect(findProblems(r.value)).toEqual([]);
      else expect(r.message.length).toBeGreaterThan(10);
    }
    for (const bad of ['', '[]', 'null', '5', '{"parts":[1,null,{}]}', '{"parts":{}}'])
      expect(fromFile(bad).ok).toBe(false);
    expect(unpack('not packed')).toBeNull();
    expect(unpack('A'.repeat(MAX_PACKED + 1))).toBeNull();
    expect(fromFile('x'.repeat(60_000)).ok).toBe(false);
  });

  it('cleans up hostile text and huge numbers', () => {
    const nasty = {
      ...coffee,
      title: `<img src=x onerror=alert(1)>${'A'.repeat(500)}`,
      story: 'line\u0000one\u202Etwo',
      parts: coffee.parts.map((p) => ({ ...p, howOften: 1e9, evil: () => 1 })),
    };
    const r = parseDrawing(nasty);
    if (!r.ok) throw new Error(r.message);
    expect(r.value.title.length).toBeLessThanOrEqual(40);
    expect(r.value.story).toBe('line one two');
    expect(r.value.parts.every((p) => p.howOften === 20)).toBe(true);
    expect(Object.keys(r.value.parts[0] ?? {})).not.toContain('evil');
    expect(parseDrawing({ ...coffee, parts: Array(13).fill(coffee.parts[0]) }).ok).toBe(false);
  });
});
