/**
 * types.ts
 * What it does: the shapes of data the whole app agrees on.
 * Why it exists: if you understand these few types, you can read every other file.
 *
 * The big idea is the suspect set. Suspects are stored as ONE whole number. Each part owns
 * one bit of it, like a row of light switches: 1 = still suspected, 0 = cleared.
 * With three parts, 5 is 101 in binary: parts 0 and 2 are suspects, part 1 is cleared.
 */

/** Something that could be broken. The engine only uses `prior` and `swapMin`. */
export interface Part {
  name: string;
  /** How often this part is the culprit, compared with the others (6 is twice as likely as 3). */
  prior: number;
  /** Minutes to replace or fix it. */
  swapMin: number;
  /** Index of the part that feeds this one, or null for the source. Used to draw the diagram. */
  fedBy: number | null;
  /** What the replace button says, if "Replace …" does not fit ("Wipe the plate"). */
  fix?: string;
}

/** Something you can check. The engine only uses `min` and `failMask`. */
export interface Test {
  name: string;
  /** Minutes the check takes. */
  min: number;
  /** One bit per part: 1 means "this check reads BAD when that part is the broken one". */
  failMask: number;
  /** Index of the part this check hangs from on the diagram. */
  at: number;
  /** What the learner reads when the check comes back good or bad. */
  good: string;
  bad: string;
}

/** A playable case. */
export interface Case {
  id: string;
  title: string;
  story: string;
  safety?: string;
  parts: Part[];
  tests: Test[];
  /** The part that is not working. This is the complaint. */
  dead: number;
  /** The suspects at the start: every part that could cause the complaint. */
  start: number;
  /** Where the weights and minutes came from, or "Estimate". */
  source: string;
}

/** A move: run check number i, or replace part number i. */
export interface Action {
  kind: 'test' | 'swap';
  i: number;
}

/** How good a move was. "wasted" means it could not tell you anything new. */
export type Grade = 'best' | 'good' | 'slip' | 'miss' | 'wasted';

/** The four habits that cost people time. */
export type Habit = 'swapped-too-early' | 'already-knew' | 'weak-split' | 'ruled-out-part';

/** One graded move. */
export interface Move {
  /** Suspects before and after the move. After is 0 once the fault is fixed. */
  before: number;
  action: Action;
  after: number;
  /** Extra minutes this move costs on average, compared with the best move. */
  lost: number;
  grade: Grade;
  tag: Habit | 'none';
  best: Action;
}
