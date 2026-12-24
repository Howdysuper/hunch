/** coffee.ts: a coffee maker that stays cold. Teaches using a clue from a part that still works. */
import type { Drawing } from '../builder/buildCase';

export const coffee: Drawing = {
  title: 'The coffee maker is cold',
  story: 'The hot plate is not getting hot. The clock on the front has its own small light.',
  deadPart: 'Hot plate',
  wallPower: true,
  source: 'Estimate',
  parts: [
    {
      name: 'Outlet',
      fedBy: null,
      howOften: 3,
      swapMin: 2,
      checkMin: 1,
      check: 'Does a phone charge at this outlet?',
      good: 'Phone charges',
      bad: 'No charge',
      fix: 'Use another outlet',
    },
    {
      name: 'Cord',
      fedBy: 'Outlet',
      alsoProves: [], // a meter test sees one part, with the power off
      howOften: 2,
      swapMin: 10,
      checkMin: 3,
      check: 'Does the cord pass a meter test?',
      good: 'Beeps',
      bad: 'No beep',
    },
    {
      name: 'Power switch',
      fedBy: 'Cord',
      alsoProves: [], // a meter test sees one part, with the power off
      howOften: 3,
      swapMin: 12,
      checkMin: 2,
      check: 'Does the switch pass a meter test?',
      good: 'Beeps',
      bad: 'No beep',
    },
    {
      name: 'Thermal fuse',
      fedBy: 'Power switch',
      alsoProves: [], // a meter test sees one part, with the power off
      howOften: 4,
      swapMin: 15,
      checkMin: 3,
      check: 'Does the fuse pass a meter test?',
      good: 'Beeps',
      bad: 'No beep',
    },
    {
      name: 'Heater',
      fedBy: 'Thermal fuse',
      alsoProves: [], // a meter test sees one part, with the power off
      howOften: 1,
      swapMin: 25,
      checkMin: 4,
      check: 'Does the heater pass a meter test?',
      good: '22 ohms',
      bad: 'No reading',
    },
    { name: 'Hot plate', fedBy: 'Heater', howOften: 1, swapMin: 20, checkMin: null },
    {
      name: 'Clock light',
      fedBy: 'Cord',
      howOften: 1,
      swapMin: 15,
      checkMin: 1,
      check: 'Is the clock light on?',
      good: 'Light on',
      bad: 'Light off',
    },
  ],
};
