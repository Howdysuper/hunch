/**
 * draft.ts
 * What it does: holds a machine while it is being typed.
 * Why it exists: a finished drawing connects parts by name, but names change on every key
 * press. A draft connects them by a fixed key instead, so renaming never breaks a wire.
 */
import type { Drawing, DrawnPart } from './buildCase';
import { guessFor } from './guess';
import { newPart, quickChain } from './quickChain';

export interface DraftPart extends Omit<DrawnPart, 'fedBy' | 'alsoProves'> {
  key: number;
  /** Key of the part that feeds this one, or null for the source. */
  fedBy: number | null;
  /** Keys of the other parts that its check proves. See DrawnPart. */
  alsoProves?: number[] | undefined;
}

export interface Draft {
  title: string;
  story: string;
  wallPower: boolean;
  source: string;
  parts: DraftPart[];
  /** Key of the part that is not working. */
  dead: number | null;
}

export const EMPTY_DRAFT: Draft = {
  title: '',
  story: '',
  wallPower: false,
  source: 'Estimate',
  parts: [],
  dead: null,
};

const nextKey = (parts: readonly DraftPart[]): number =>
  Math.max(-1, ...parts.map((p) => p.key)) + 1;

/** Give each part a key, and connect by key. */
function withKeys(parts: readonly DrawnPart[]): DraftPart[] {
  const keyOf = new Map(parts.map((p, key) => [p.name, key]));
  return parts.map(({ alsoProves, ...p }, key) => ({
    ...p,
    key,
    fedBy: p.fedBy === null ? null : (keyOf.get(p.fedBy) ?? null),
    ...(alsoProves && { alsoProves: alsoProves.flatMap((n) => keyOf.get(n) ?? []) }),
  }));
}

/** Open a finished drawing for editing. */
export function fromDrawing(d: Drawing): Draft {
  const parts = withKeys(d.parts);
  const dead = parts.find((p) => p.name === d.deadPart)?.key ?? null;
  return { title: d.title, story: d.story, wallPower: d.wallPower, source: d.source, parts, dead };
}

/** Start again from a typed line. The last part is assumed to be the one not working. */
export function fromChain(draft: Draft, text: string): Draft {
  const parts = withKeys(quickChain(text));
  return { ...draft, parts, dead: parts.at(-1)?.key ?? null };
}

/** Turn the draft into a drawing the engine understands. */
export function toDrawing(d: Draft): Drawing {
  const nameOf = (key: number | null): string | null =>
    key === null ? null : (d.parts.find((p) => p.key === key)?.name.trim() ?? '');
  const deadPart = nameOf(d.dead) ?? '';
  return {
    title: d.title.trim() || (deadPart ? `${deadPart} is not working` : 'My machine'),
    story: d.story.trim(),
    deadPart,
    wallPower: d.wallPower,
    source: d.source,
    parts: d.parts.map(({ key: _, alsoProves, ...p }) => ({
      ...p,
      name: p.name.trim(),
      fedBy: nameOf(p.fedBy),
      ...(alsoProves && { alsoProves: alsoProves.flatMap((k) => nameOf(k) || []) }),
    })),
  };
}

/** Add an empty part, fed by the last one. */
export function addPart(d: Draft): Draft {
  const key = nextKey(d.parts);
  const part: DraftPart = {
    ...newPart('', null),
    alsoProves: undefined,
    key,
    fedBy: d.parts.at(-1)?.key ?? null,
  };
  return { ...d, parts: [...d.parts, part], dead: d.dead ?? key };
}

/** True if the numbers are still our first guess, so nobody has corrected them. */
function isGuess(p: DraftPart): boolean {
  const g = guessFor(p.name);
  return p.howOften === g.howOften && p.swapMin === g.swapMin && p.checkMin === g.checkMin;
}

/** Change one part. A new name also gets new first guesses, but never over a corrected number. */
export function changePart(d: Draft, key: number, change: Partial<DraftPart>): Draft {
  const changed = (p: DraftPart): DraftPart => {
    const guess = change.name !== undefined && isGuess(p) ? guessFor(change.name) : {};
    return { ...p, ...guess, ...change };
  };
  return { ...d, parts: d.parts.map((p) => (p.key === key ? changed(p) : p)) };
}

/** Remove a part, and connect whatever it fed to the part that fed it. */
export function removePart(d: Draft, key: number): Draft {
  const gone = d.parts.find((p) => p.key === key);
  const parts = d.parts
    .filter((p) => p.key !== key)
    .map((p) => (p.fedBy === key ? { ...p, fedBy: gone?.fedBy ?? null } : p))
    .map((p) => (p.alsoProves ? { ...p, alsoProves: p.alsoProves.filter((k) => k !== key) } : p));
  return { ...d, parts, dead: d.dead === key ? (parts.at(-1)?.key ?? null) : d.dead };
}
