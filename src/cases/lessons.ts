/**
 * lessons.ts
 * What it does: four tiny cases, one for each habit.
 * Why it exists: you play first and read one short idea after. In lessons 2 and 4 someone has
 * already made a move or two, so the learner starts with something to remember.
 */
import type { Drawing } from '../builder/buildCase';
import type { Habit } from '../engine/types';

export interface Lesson {
  id: string;
  habit: Habit;
  drawing: Drawing;
  /** The part that is broken. Lessons are the same every time. */
  fault: string;
  /** Parts whose checks were already run before the learner starts. */
  opening: string[];
}

const car: Drawing = {
  title: 'The toy car is dead',
  story: 'It worked yesterday. A new battery pack takes 8 minutes to fit.',
  deadPart: 'Motor',
  wallPower: false,
  source: 'Estimate',
  parts: [
    {
      name: 'Battery pack',
      fedBy: null,
      howOften: 5,
      swapMin: 8,
      checkMin: 1,
      check: 'Does the battery light glow?',
      good: 'Glows',
      bad: 'Dark',
    },
    {
      name: 'Switch',
      fedBy: 'Battery pack',
      howOften: 4,
      swapMin: 6,
      checkMin: 1,
      check: 'Does power get past the switch?',
      good: '6 V',
      bad: '0 V',
    },
    { name: 'Motor', fedBy: 'Switch', howOften: 3, swapMin: 10, checkMin: null },
  ],
};

const speaker: Drawing = {
  title: 'The speaker is silent',
  story: 'A friend already checked the Bluetooth link: its light moves with the music.',
  deadPart: 'Speaker cone',
  wallPower: false,
  source: 'Estimate',
  parts: [
    {
      name: 'Phone',
      fedBy: null,
      howOften: 4,
      swapMin: 3,
      checkMin: 1,
      check: 'Does the phone play out loud?',
      good: 'Plays',
      bad: 'Silent',
      fix: 'Restart the phone',
    },
    {
      name: 'Bluetooth link',
      fedBy: 'Phone',
      howOften: 5,
      swapMin: 4,
      checkMin: 1,
      check: 'Does its light move with the music?',
      good: 'It moves',
      bad: 'It is still',
      fix: 'Pair it again',
    },
    {
      name: 'Amplifier',
      fedBy: 'Bluetooth link',
      howOften: 3,
      swapMin: 14,
      checkMin: 2,
      check: 'Is there signal at the cone wires?',
      good: 'Signal',
      bad: 'No signal',
    },
    { name: 'Speaker cone', fedBy: 'Amplifier', howOften: 2, swapMin: 9, checkMin: null },
  ],
};

const hose: Drawing = {
  title: 'No water at the nozzle',
  story: 'The hose is long, and the middle joint is buried under a hedge.',
  deadPart: 'Nozzle',
  wallPower: false,
  source: 'Estimate',
  parts: [
    {
      name: 'Tap',
      fedBy: null,
      howOften: 2,
      swapMin: 12,
      checkMin: 2,
      check: 'Does water leave the tap?',
      good: 'Water',
      bad: 'Dry',
    },
    {
      name: 'First hose',
      fedBy: 'Tap',
      howOften: 3,
      swapMin: 6,
      checkMin: 9,
      check: 'Dig out the joint: is it wet?',
      good: 'Water',
      bad: 'Dry',
      fix: 'Unkink the first hose',
    },
    {
      name: 'Second hose',
      fedBy: 'First hose',
      howOften: 3,
      swapMin: 6,
      checkMin: 1,
      check: 'Take off the nozzle: any water?',
      good: 'Water',
      bad: 'Dry',
      fix: 'Unkink the second hose',
    },
    {
      name: 'Nozzle',
      fedBy: 'Second hose',
      howOften: 2,
      swapMin: 4,
      checkMin: null,
      fix: 'Clean the nozzle',
    },
  ],
};

const bike: Drawing = {
  title: 'The bike light is out',
  story: 'The front light is dead. The horn shares its battery, and someone just heard the horn.',
  deadPart: 'Front light',
  wallPower: false,
  source: 'Estimate',
  parts: [
    {
      name: 'Battery',
      fedBy: null,
      howOften: 8,
      swapMin: 3,
      checkMin: 2,
      check: 'Does the battery read 6 V?',
      good: '6.1 V',
      bad: '2 V',
    },
    {
      name: 'Horn',
      fedBy: 'Battery',
      howOften: 1,
      swapMin: 10,
      checkMin: 1,
      check: 'Does the horn sound?',
      good: 'Loud',
      bad: 'Silent',
    },
    {
      name: 'Light switch',
      fedBy: 'Battery',
      howOften: 3,
      swapMin: 8,
      checkMin: 2,
      check: 'Is there power after the switch?',
      good: '6 V',
      bad: '0 V',
    },
    {
      name: 'Wire',
      fedBy: 'Light switch',
      howOften: 3,
      swapMin: 7,
      checkMin: 2,
      check: 'Is there power at the light?',
      good: '6 V',
      bad: '0 V',
    },
    { name: 'Front light', fedBy: 'Wire', howOften: 2, swapMin: 9, checkMin: null },
  ],
};

export const LESSONS: readonly Lesson[] = [
  { id: 'test-first', habit: 'swapped-too-early', drawing: car, fault: 'Switch', opening: [] },
  {
    id: 'use-it',
    habit: 'already-knew',
    drawing: speaker,
    fault: 'Speaker cone',
    opening: ['Bluetooth link'],
  },
  { id: 'watch-clock', habit: 'weak-split', drawing: hose, fault: 'Second hose', opening: [] },
  { id: 'keep-list', habit: 'ruled-out-part', drawing: bike, fault: 'Wire', opening: ['Horn'] },
];

export const lessonById = (id: string | null): Lesson | undefined =>
  LESSONS.find((l) => l.id === id);
