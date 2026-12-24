/**
 * vacuum.ts: a vacuum that picks nothing up. The marks come from real repairs: one mark is about 50 of them.
 * data/README.md says where the counts come from, and what we had to choose. A test checks them.
 */
import type { Drawing } from '../builder/buildCase';

export const vacuum: Drawing = {
  title: 'The vacuum picks nothing up',
  story:
    'A neighbor left this vacuum with a note: “Does not pick up.” Nobody has switched it on yet, so you do not know if it even starts.',
  deadPart: 'Brush head',
  wallPower: true,
  source: 'One mark is about 50 real repairs (DustUp data). The minutes are estimates.',
  parts: [
    {
      name: 'Cord',
      fedBy: null,
      alsoProves: [], // a meter test sees one part, with the power off
      howOften: 11,
      swapMin: 15,
      checkMin: 3,
      check: 'Does the cord pass a meter test?',
      good: 'Beeps',
      bad: 'No beep',
    },
    {
      name: 'Switch',
      fedBy: 'Cord',
      alsoProves: [], // a meter test sees one part, with the power off
      howOften: 5,
      swapMin: 12,
      checkMin: 5,
      check: 'Does the switch pass a meter test?',
      good: 'Beeps',
      bad: 'No beep',
    },
    {
      name: 'Circuit board',
      fedBy: 'Switch',
      howOften: 6,
      swapMin: 25,
      checkMin: 1,
      check: 'Is the power light on?',
      good: 'Light on',
      bad: 'Light off',
    },
    {
      name: 'Motor',
      fedBy: 'Circuit board',
      howOften: 8,
      swapMin: 30,
      checkMin: 1,
      check: 'Does the motor run?',
      good: 'It hums',
      bad: 'Silent',
    },
    {
      name: 'Filter',
      fedBy: 'Motor',
      alsoProves: [], // looking at a filter says nothing about the motor
      howOften: 2,
      swapMin: 4,
      checkMin: 2,
      check: 'Can you see light through the filter?',
      good: 'Light gets through',
      bad: 'Packed with dust',
      fix: 'Put in a clean filter',
    },
    {
      name: 'Dust bag',
      fedBy: 'Filter',
      howOften: 1,
      swapMin: 3,
      checkMin: 2,
      check: 'With the hose off, does the inlet pull?',
      good: 'Strong pull',
      bad: 'Weak pull',
      fix: 'Put in a new bag',
    },
    {
      name: 'Hose',
      look: 'duct', // a wide hose for air, not a garden hose
      fedBy: 'Dust bag',
      howOften: 7,
      swapMin: 8,
      checkMin: 1,
      check: 'Does the end of the hose pull?',
      good: 'Strong pull',
      bad: 'Weak pull',
      fix: 'Clear or change the hose',
    },
    {
      name: 'Brush head',
      fedBy: 'Hose',
      howOften: 1,
      swapMin: 6,
      checkMin: null,
      fix: 'Clean the brush head',
    },
  ],
};
