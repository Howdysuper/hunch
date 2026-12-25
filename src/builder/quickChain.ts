/**
 * quickChain.ts
 * What it does: turns "Outlet > Cord > Switch > Bulb" into connected parts.
 * Why it exists: most machines are mostly a line. Typing the line once is faster than filling
 * in a form for each part, which matters when a judge names a machine and is waiting.
 */
import type { DrawnPart } from './buildCase';
import { guessFor } from './guess';
import { cleanText } from './parse';
import { MAX_NAME, MAX_PARTS } from './validate';

/** Starting numbers for a new part. The person then changes the ones that are wrong. */
export const newPart = (name: string, fedBy: string | null): DrawnPart => ({
  name,
  fedBy,
  ...guessFor(name),
});

/** Make a line of parts, each fed by the one before it. Repeated names are skipped. */
export function quickChain(text: string): DrawnPart[] {
  const names = text
    .split(/>|→|,|\n/)
    .map((n) => cleanText(n, MAX_NAME))
    .filter((n, i, all) => n && all.findIndex((x) => x.toLowerCase() === n.toLowerCase()) === i)
    .slice(0, MAX_PARTS);
  return names.map((name, i) => newPart(name, names[i - 1] ?? null));
}
