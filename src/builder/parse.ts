/**
 * parse.ts
 * What it does: turns untrusted data (a file, a link, a QR code) into a safe drawing.
 * Why it exists: an imported case could be damaged or made to cause trouble. Every field is
 * checked, text is cut to a limit, and anything unexpected is dropped. React shows the text as
 * plain text, so it can never run as HTML.
 */
import type { Drawing, DrawnPart } from './buildCase';
import { isLook } from './lookFor';
import { findProblems, MAX_NAME, MAX_PARTS, MAX_STORY, MAX_WEIGHT } from './validate';

export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

type Raw = Record<string, unknown>;

export const isObject = (x: unknown): x is Raw =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/** Plain text only: no control characters, no invisible direction marks, limited length. */
export function cleanText(x: unknown, max: number): string {
  if (typeof x !== 'string') return '';
  return x
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
}

const numberOr = (x: unknown, fallback: number): number =>
  typeof x === 'number' && Number.isFinite(x) ? x : fallback;

function parsePart(x: unknown): DrawnPart | null {
  if (!isObject(x)) return null;
  const extra = (key: 'check' | 'good' | 'bad' | 'fix'): Partial<DrawnPart> => {
    const text = cleanText(x[key], MAX_NAME);
    return text ? { [key]: text } : {};
  };
  return {
    name: cleanText(x.name, MAX_NAME),
    fedBy: x.fedBy === null ? null : cleanText(x.fedBy, MAX_NAME),
    howOften: Math.min(MAX_WEIGHT, Math.max(1, Math.round(numberOr(x.howOften, 1)))),
    swapMin: numberOr(x.swapMin, NaN), // NaN is caught by findProblems
    checkMin: x.checkMin === null ? null : numberOr(x.checkMin, NaN),
    ...extra('check'),
    ...extra('good'),
    ...extra('bad'),
    ...extra('fix'),
    ...(Array.isArray(x.alsoProves)
      ? { alsoProves: x.alsoProves.slice(0, MAX_PARTS).map((n) => cleanText(n, MAX_NAME)) }
      : {}),
    ...(isLook(x.look) ? { look: x.look } : {}), // cases from before 3D have no shape
  };
}

/** Check a drawing from outside the app. */
export function parseDrawing(x: unknown): Parsed<Drawing> {
  if (!isObject(x) || !Array.isArray(x.parts))
    return { ok: false, message: 'This is not a Hunch case.' };
  if (x.parts.length > MAX_PARTS)
    return { ok: false, message: `This case has more than ${MAX_PARTS} parts.` };
  const parts = x.parts.map(parsePart).filter((p) => p !== null);
  const value: Drawing = {
    title: cleanText(x.title, MAX_NAME) || 'Untitled case',
    story: cleanText(x.story, MAX_STORY),
    deadPart: cleanText(x.deadPart, MAX_NAME),
    wallPower: x.wallPower === true,
    parts,
    source: cleanText(x.source, MAX_STORY) || 'Estimate',
  };
  const [first] = findProblems(value);
  if (!first) return { ok: true, value };
  const where = first.part === undefined ? '' : ` (part ${first.part + 1})`;
  return { ok: false, message: `This case is damaged${where}: ${first.message}` };
}
