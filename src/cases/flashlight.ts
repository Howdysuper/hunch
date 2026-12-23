/** flashlight.ts: a flashlight with three parts. Teaches how to play. */
import type { Drawing } from '../builder/buildCase';

export const flashlight: Drawing = {
  title: 'The flashlight will not turn on',
  story: 'You click the switch and get nothing.',
  deadPart: 'Bulb',
  wallPower: false,
  source: 'Estimate',
  parts: [
    {
      name: 'Batteries',
      fedBy: null,
      howOften: 4,
      swapMin: 3,
      checkMin: 2,
      check: 'Do the batteries read 1.5 V?',
      good: '1.5 V each',
      bad: '0.9 V each',
    },
    {
      name: 'Switch',
      fedBy: 'Batteries',
      howOften: 3,
      swapMin: 9,
      checkMin: 1,
      check: 'Does power reach the bulb?',
      good: '3 V',
      bad: '0 V',
    },
    { name: 'Bulb', fedBy: 'Switch', howOften: 4, swapMin: 4, checkMin: null },
  ],
};
