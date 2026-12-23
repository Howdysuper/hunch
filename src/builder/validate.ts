/**
 * validate.ts
 * What it does: finds mistakes in a drawing and says them in plain words.
 * Why it exists: the builder shows each message next to the box that caused it, and nothing
 * reaches the engine until the drawing makes sense.
 */
import type { Case } from '../engine/types';
import { count, has } from '../engine/solver';
import { buildCase, LoopError, type Drawing } from './buildCase';

export const MIN_PARTS = 3;
export const MAX_PARTS = 12;
export const MAX_NAME = 40;
export const MAX_STORY = 240;
export const MAX_MINUTES = 240;
export const MAX_WEIGHT = 20;

export type Field = 'title' | 'parts' | 'name' | 'fedBy' | 'swapMin' | 'checkMin' | 'deadPart';

export interface Problem {
  field: Field;
  /** Which part the message belongs to, if any. */
  part?: number;
  message: string;
}

const goodMinutes = (n: number): boolean => Number.isFinite(n) && n > 0 && n <= MAX_MINUTES;

function partProblems(d: Drawing): Problem[] {
  const out: Problem[] = [];
  const names = d.parts.map((p) => p.name.trim().toLowerCase());
  d.parts.forEach((p, part) => {
    const name = names[part] ?? '';
    if (!name) out.push({ field: 'name', part, message: 'Give this part a name.' });
    else if (names.indexOf(name) !== part)
      out.push({ field: 'name', part, message: `Two parts are called ${p.name}. Rename one.` });
    if (p.fedBy !== null && !d.parts.some((x) => x.name === p.fedBy))
      out.push({ field: 'fedBy', part, message: 'Pick what feeds this part.' });
    if (!goodMinutes(p.swapMin))
      out.push({ field: 'swapMin', part, message: `Use 1 to ${MAX_MINUTES} minutes.` });
    if (p.checkMin !== null && !goodMinutes(p.checkMin))
      out.push({ field: 'checkMin', part, message: `Use 1 to ${MAX_MINUTES} minutes.` });
  });
  return out;
}

/** Every mistake that stops this drawing from being played. */
export function findProblems(d: Drawing): Problem[] {
  const out = partProblems(d);
  if (d.parts.length < MIN_PARTS)
    out.push({ field: 'parts', message: `Add at least ${MIN_PARTS} parts.` });
  if (d.parts.length > MAX_PARTS)
    out.push({ field: 'parts', message: `Use ${MAX_PARTS} parts at most.` });
  if (!d.parts.some((p) => p.name === d.deadPart))
    out.push({ field: 'deadPart', message: 'Pick the part that is not working.' });
  if (out.length) return out;
  try {
    const c = buildCase(d);
    if (count(c.start) < 2)
      out.push({
        field: 'deadPart',
        message: `Nothing feeds ${d.deadPart}, so there is only one suspect. Pick a part further down the line.`,
      });
  } catch (e) {
    if (!(e instanceof LoopError)) throw e;
    const part = d.parts.findIndex((p) => p.name === e.part);
    out.push({ field: 'fedBy', part, message: e.message });
  }
  return out;
}

/** Suspects that no check can tell apart, as groups of part names. */
export function lookAlikes(c: Case): string[][] {
  const groups = new Map<string, string[]>();
  c.parts.forEach((p, i) => {
    if (!has(c.start, i)) return;
    // How every check would read if this part were broken, such as "0110".
    const pattern = c.tests.map((t) => (has(t.failMask, i) ? 1 : 0)).join('');
    groups.set(pattern, [...(groups.get(pattern) ?? []), p.name]);
  });
  return [...groups.values()].filter((g) => g.length > 1);
}
