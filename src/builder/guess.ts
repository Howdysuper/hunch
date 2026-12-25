/**
 * guess.ts
 * What it does: makes a first guess about a typed part from its name: how often it fails, the
 * minutes to fix and to check it, and what its check should ask.
 * Why it exists: if every part starts with the same numbers, there is nothing to weigh, and the
 * best plan is always to split the line in half. A fuse and a motor are not the same job.
 *
 * These are our estimates, close to the ones in the nine ready cases. They are not data. The
 * builder says so, and the person changes the ones that are wrong.
 */
import type { DrawnPart } from './buildCase';
import { lookFor, type Look } from './lookFor';

export type Numbers = Pick<DrawnPart, 'howOften' | 'swapMin'> & { checkMin: number };

/** For a part we know nothing about. */
const NO_IDEA: Numbers = { howOften: 3, swapMin: 10, checkMin: 2 };

/** How often it fails (1 rarely, 3 sometimes, 6 often), minutes to fix it, minutes to check it. */
const FIRST_GUESS: Partial<Record<Look, [howOften: number, swapMin: number, checkMin: number]>> = {
  battery: [6, 3, 2],
  switch: [3, 10, 2],
  cable: [3, 8, 3],
  hub: [1, 25, 2],
  board: [1, 20, 3],
  motor: [1, 25, 1],
  wheel: [3, 8, 1],
  bulb: [6, 3, 1],
  fan: [1, 20, 1],
  tank: [1, 15, 1],
  pump: [1, 20, 2],
  hose: [3, 6, 1],
  nozzle: [6, 5, 2],
  filter: [6, 4, 2],
  bag: [6, 3, 1],
  brush: [3, 6, 1],
  duct: [3, 6, 1],
  sensor: [3, 12, 2],
  fuse: [3, 3, 2],
  outlet: [1, 2, 1],
  plate: [1, 20, 4],
  screen: [1, 20, 1],
  spool: [3, 5, 1],
  speaker: [1, 12, 1],
  card: [3, 5, 1],
};

/** Parts that look like the ones above, but are a much bigger job. */
const BIG_JOBS: readonly [ending: RegExp, numbers: [number, number, number]][] = [
  [/\b(car|truck) battery$/i, [6, 20, 2]],
  [/\bengine$/i, [1, 240, 1]],
];

export function guessFor(name: string): Numbers {
  const big = BIG_JOBS.find(([ending]) => ending.test(name))?.[1];
  const known = big ?? FIRST_GUESS[lookFor(name)];
  if (!known) return NO_IDEA;
  const [howOften, swapMin, checkMin] = known;
  return { howOften, swapMin, checkMin };
}

/** "Battery" reads better as "the battery" inside a question, but "USB cable" stays as it is. */
const inSentence = (name: string): string =>
  /^[A-Z][a-z]+(\s|$)/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;

/**
 * What you would really look at, by the last word of the name. Each question is true only if the
 * part AND everything before it works, because that is what a good reading clears.
 * A brake cable has no power in it, so a cable has to say what kind it is.
 */
const QUESTIONS: readonly [ending: RegExp, ask: (part: string) => string][] = [
  [
    /(^switch|\b(battery|batteries|outlet|socket|plug|fuse|breaker|cord|wire|charger|adapter|relay|(power|light|timer|main|on-off) switch|(power|motor|charging|usb|extension) cable))$/i,
    (part) => `Any power after the ${part}?`,
  ],
  [/\b(pump|hose|pipe|tube|tap|faucet|tank)$/i, (part) => `Any flow after the ${part}?`],
  [/\b(motor|engine|compressor)$/i, (part) => `Does the ${part} run?`],
  [/\b(fan|wheel|gear|pulley|propeller)$/i, (part) => `Does the ${part} turn?`],
  [/\b(light|lamp|bulb|led|screen|display|monitor)$/i, (part) => `Does the ${part} come on?`],
  [/\b(heater|burner)$/i, (part) => `Does the ${part} get hot?`],
];

/** What a check asks if nobody wrote a question for it. */
export function askAbout({ name, alsoProves }: Pick<DrawnPart, 'name' | 'alsoProves'>): string {
  const part = inSentence(name);
  if (alsoProves?.length === 0) return `Is the ${part} good by itself?`;
  const known = QUESTIONS.find(([ending]) => ending.test(name));
  return known ? known[1](part) : `Does it work as far as the ${part}?`;
}
