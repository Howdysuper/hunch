/**
 * buildCase.ts
 * What it does: turns a drawing ("what feeds this part?") into a playable case.
 * Why it exists: nobody writes answers for Hunch. You say how a machine is connected, and
 * this file works out what each check would tell you. All eight ready cases use it too.
 *
 * The one rule: a check on a part reads bad if that part, or anything feeding it, is broken.
 * Some checks see less. A meter that beeps on a cord says nothing about the outlet before it, so a
 * check can also list exactly what it proves.
 *
 * So a check on the part that is not working could only read bad. It is left out, because nobody
 * should pay minutes for an answer they already have.
 */
import type { Case, Part, Test } from '../engine/types';
import { lookFor, type Look } from './lookFor';

/** One part as the learner types it. */
export interface DrawnPart {
  name: string;
  /** Name of the part that feeds this one, or null for the source. */
  fedBy: string | null;
  howOften: number;
  swapMin: number;
  /** Minutes to check it, or null if it cannot be checked. */
  checkMin: number | null;
  /** Optional wording. Without it the check asks if the machine works as far as this part. */
  check?: string;
  good?: string;
  bad?: string;
  fix?: string;
  /**
   * Leave this out if a good reading proves every part before this one too, as a voltage does.
   * Otherwise, name the other parts it proves. An empty list means it tests only this part.
   */
  alsoProves?: string[] | undefined;
  /** Its shape on the bench. Without it, the name decides. */
  look?: Look | undefined;
}

/** A case with a shape for each part. The engine never sees the shapes. */
export interface Machine extends Case {
  looks: Look[];
}

/** A whole drawing. */
export interface Drawing {
  title: string;
  story: string;
  /** The part that is not working: this is the complaint. */
  deadPart: string;
  /** Wall power adds a safety line to the case. */
  wallPower: boolean;
  parts: DrawnPart[];
  /** Where the numbers came from. */
  source: string;
}

export const SAFETY_LINE = 'Unplug it first. Do not open powered equipment.';

/** Thrown when the drawing feeds back into itself. `part` is where we noticed. */
export class LoopError extends Error {
  constructor(readonly part: string) {
    super(`${part} ends up feeding itself. Change what feeds it.`);
  }
}

/** The part itself plus everything that feeds it, as a suspect number. */
function upstream(d: Drawing, at: Map<string, number>, i: number): number {
  let mask = 0;
  let k: number | undefined = i;
  while (k !== undefined) {
    const part: DrawnPart | undefined = d.parts[k];
    if (!part) break;
    if ((mask >> k) & 1) throw new LoopError(part.name); // we have been here before
    mask |= 1 << k; // switch this part's bit on
    k = part.fedBy === null ? undefined : at.get(part.fedBy); // walk one step toward the source
  }
  return mask;
}

/** The parts that a good reading clears, as a suspect number. */
function provenBy(d: Drawing, at: Map<string, number>, i: number): number {
  const path = upstream(d, at, i);
  const also = d.parts[i]?.alsoProves;
  if (!also) return path;
  const listed = also.reduce((mask, name) => mask | (1 << (at.get(name) ?? i)), 1 << i);
  return listed & path; // a check cannot prove a part that does not feed it
}

/** "Battery" reads better as "the battery" inside a question, but "USB cable" stays as it is. */
const inSentence = (name: string): string =>
  /^[A-Z][a-z]+(\s|$)/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;

/** What a check asks if nobody wrote a question for it. */
const askAbout = ({ name, alsoProves }: DrawnPart): string =>
  alsoProves?.length === 0
    ? `Is the ${inSentence(name)} good by itself?`
    : `Does it work as far as the ${inSentence(name)}?`;

/** Build the playable case. */
export function buildCase(d: Drawing, id = 'custom'): Machine {
  const at = new Map(d.parts.map((p, i) => [p.name, i]));
  const parts: Part[] = d.parts.map((p) => ({
    name: p.name,
    prior: p.howOften,
    swapMin: p.swapMin,
    fedBy: p.fedBy === null ? null : (at.get(p.fedBy) ?? null),
    ...(p.fix ? { fix: p.fix } : {}),
  }));
  const dead = at.get(d.deadPart) ?? 0;
  const start = upstream(d, at, dead);
  const tests: Test[] = d.parts.flatMap((p, i) =>
    p.checkMin === null
      ? []
      : [
          {
            name: p.check ?? askAbout(p),
            min: p.checkMin,
            failMask: provenBy(d, at, i),
            at: i,
            good: p.good ?? 'Yes',
            bad: p.bad ?? 'No',
          },
        ],
  );
  const couldReadBothWays = (t: Test): boolean =>
    (start & t.failMask) !== 0 && (start & ~t.failMask) !== 0;
  return {
    id,
    title: d.title,
    story: d.story,
    ...(d.wallPower ? { safety: SAFETY_LINE } : {}),
    parts,
    tests: tests.filter(couldReadBothWays),
    dead,
    start,
    source: d.source,
    looks: d.parts.map((p) => p.look ?? lookFor(p.name)),
  };
}
