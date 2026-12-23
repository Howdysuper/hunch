/**
 * classCodes.ts
 * What it does: the two messages of class mode: a case going out, and a result coming back.
 * Why it exists: teacher and student devices never talk to a server. Each message is packed
 * into a link or QR code, and checked field by field when it arrives.
 */
import type { Drawing } from '../builder/buildCase';
import { cleanText, isObject, parseDrawing, type Parsed } from '../builder/parse';
import { pack, unpack } from '../builder/share';
import { READY_CASES, readyCase } from '../cases';
import type { Habit } from '../engine/types';
import type { Review } from '../game/review';

export const HABIT_ORDER: readonly Habit[] = [
  'swapped-too-early',
  'already-knew',
  'weak-split',
  'ruled-out-part',
];

export const MAX_NICKNAME = 12;

/** What a teacher sends out. */
export interface Assignment {
  code: string;
  drawing: Drawing;
}

/** What a student sends back. */
export interface ClassResult {
  /** Random, so importing the same result twice counts once. */
  id: string;
  code: string;
  nickname: string;
  title: string;
  at: number;
  score: number;
  minutes: number;
  perfect: number;
  moves: number;
  /** Minutes lost to each habit, in HABIT_ORDER. */
  habits: number[];
}

/** No 0, O, 1, I or L, so a code can be read out loud. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const randomText = (length: number): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)))
    .map((n) => LETTERS[n % LETTERS.length])
    .join('');

export const newClassCode = (): string => randomText(5);

/** Nicknames: letters, numbers, spaces and dashes. */
export const cleanNickname = (x: unknown): string =>
  cleanText(x, 60)
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .trim()
    .slice(0, MAX_NICKNAME);

const isCode = (x: string): boolean => /^[A-Z0-9]{5}$/.test(x);

/** Pack an assignment. A ready case is sent as its id, which keeps the QR code easy to scan. */
export function packAssignment({ code, drawing }: Assignment): string {
  const text = JSON.stringify(drawing);
  const ready = READY_CASES.find((r) => JSON.stringify(r.drawing) === text);
  return pack({ code, drawing: ready?.id ?? drawing });
}

/** Read an assignment from a link. */
export function parseAssignment(packed: string): Parsed<Assignment> {
  const x = unpack(packed);
  if (!isObject(x) || !isCode(cleanText(x.code, 5)))
    return { ok: false, message: 'This class link is damaged. Ask for it again.' };
  const ready = typeof x.drawing === 'string' ? readyCase(x.drawing) : undefined;
  const drawing = parseDrawing(ready?.drawing ?? x.drawing);
  if (!drawing.ok) return drawing;
  return { ok: true, value: { code: cleanText(x.code, 5), drawing: drawing.value } };
}

/** Turn a finished round into a result to send back. */
export const makeResult = (
  code: string,
  nickname: string,
  title: string,
  review: Review,
): ClassResult => ({
  id: randomText(10),
  code,
  nickname: cleanNickname(nickname),
  title,
  at: Date.now(),
  score: review.score,
  minutes: review.yourMinutes,
  perfect: review.perfectMinutes,
  moves: review.moves.length,
  habits: HABIT_ORDER.map((h) => Math.round(review.habits[h] * 10) / 10),
});

/** A number inside a range, or null. */
const inRange = (x: unknown, max: number): number | null =>
  typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : null;

/** Check a result from a link, QR code or file. */
export function parseResult(x: unknown): Parsed<ClassResult> {
  const bad: Parsed<ClassResult> = { ok: false, message: 'This is not a Hunch class result.' };
  if (!isObject(x) || !Array.isArray(x.habits) || x.habits.length !== HABIT_ORDER.length)
    return bad;
  const habits = x.habits.map((h) => inRange(h, 1e6));
  const numbers = {
    at: inRange(x.at, 1e14),
    score: inRange(x.score, 100),
    minutes: inRange(x.minutes, 1e6),
    perfect: inRange(x.perfect, 1e6),
    moves: inRange(x.moves, 1e4),
  };
  const id = cleanText(x.id, 10);
  const code = cleanText(x.code, 5);
  const nickname = cleanNickname(x.nickname);
  if (!isCode(code) || !/^[A-Z0-9]{10}$/.test(id) || !nickname) return bad;
  if ([...habits, ...Object.values(numbers)].includes(null)) return bad;
  const value = { id, code, nickname, title: cleanText(x.title, 40), habits, ...numbers };
  return { ok: true, value: value as ClassResult };
}
