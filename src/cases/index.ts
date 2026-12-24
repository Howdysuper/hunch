/**
 * index.ts
 * What it does: lists the ready cases in teaching order, from everyday to technical.
 * Why it exists: the case list, the habit suggestion and the tests all read this one list.
 */
import { buildCase, type Drawing, type Machine } from '../builder/buildCase';
import type { Habit } from '../engine/types';
import { coffee } from './coffee';
import { flashlight } from './flashlight';
import { greenhouse } from './greenhouse';
import { laptop } from './laptop';
import { lights } from './lights';
import { printer } from './printer';
import { program } from './program';
import { robot } from './robot';
import { vacuum } from './vacuum';

export interface ReadyCase {
  id: string;
  drawing: Drawing;
  level: 'Start' | 'Easy' | 'Medium' | 'Hard';
  /** The one thing this case is here to teach. */
  teaches: string;
  /** The habit this case is best at fixing. */
  practices: Habit;
}

export const READY_CASES: readonly ReadyCase[] = [
  {
    id: 'flashlight',
    drawing: flashlight,
    level: 'Start',
    teaches: 'How to play, with three parts.',
    practices: 'swapped-too-early',
  },
  {
    id: 'lights',
    drawing: lights,
    level: 'Start',
    teaches: 'Splitting in half beats going one by one.',
    practices: 'weak-split',
  },
  {
    id: 'coffee',
    drawing: coffee,
    level: 'Easy',
    teaches: 'Use a clue from a part that still works.',
    practices: 'already-knew',
  },
  {
    id: 'laptop',
    drawing: laptop,
    level: 'Easy',
    teaches: 'Is it just you, or everyone?',
    practices: 'swapped-too-early',
  },
  {
    id: 'robot',
    drawing: robot,
    level: 'Medium',
    teaches: 'Weigh what a check tells you against its time.',
    practices: 'weak-split',
  },
  {
    id: 'printer',
    drawing: printer,
    level: 'Medium',
    teaches: 'Sometimes the common cause is worth fixing first.',
    practices: 'weak-split',
  },
  {
    id: 'vacuum',
    drawing: vacuum,
    level: 'Medium',
    teaches: 'Real repair records can set the odds.',
    practices: 'weak-split',
  },
  {
    id: 'program',
    drawing: program,
    level: 'Medium',
    teaches: 'The same method finds bugs in code.',
    practices: 'already-knew',
  },
  {
    id: 'greenhouse',
    drawing: greenhouse,
    level: 'Hard',
    teaches: 'Branches, and a part too expensive to guess on.',
    practices: 'ruled-out-part',
  },
];

/** Find a ready case by its id. */
export const readyCase = (id: string | null): ReadyCase | undefined =>
  READY_CASES.find((c) => c.id === id);

/** The playable version of a ready case. */
export const playable = (r: ReadyCase): Machine => buildCase(r.drawing, r.id);
