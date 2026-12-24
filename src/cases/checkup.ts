/**
 * checkup.ts
 * What it does: twelve small machines in six matched pairs, one pair for each idea Hunch teaches.
 * Why it exists: a checkup before and after practice shows if someone got better at the thinking,
 * or only remembers a case. So the two machines in a pair have the same wiring, marks and minutes,
 * and only the story is new. They are written once and dressed twice, so they always match.
 */
import { buildCase, type Drawing, type Machine } from '../builder/buildCase';
import type { Action } from '../engine/types';

/** fed by which part (null for the first), marks, minutes to replace, minutes to check. */
type Row = [fedBy: number | null, howOften: number, swapMin: number, checkMin: number | null];

/** One part's name, its check, and what the check says when it is good and bad. */
type Dress = [name: string, check?: string, good?: string, bad?: string];

interface Story {
  title: string;
  story: string;
  parts: Dress[];
}

export interface Pair {
  id: string;
  /** The idea this pair is about, as a rule that works on any machine. */
  rule: string;
  rows: Row[];
  /** Which part is not working. */
  dead: number;
  /** A part whose check was already run, and read good. */
  done?: number;
  forms: [Story, Story];
}

export const PAIRS: readonly Pair[] = [
  {
    id: 'cheap-fix',
    rule: 'A repair that is quick and likely can come before any check.',
    dead: 2,
    rows: [
      [null, 8, 1, 2],
      [0, 1, 12, 2],
      [1, 2, 10, null],
    ],
    forms: [
      {
        title: 'The TV remote does nothing',
        story: 'It is an old remote.',
        parts: [
          ['Batteries', 'Do the batteries read 1.5 V?', 'Yes', 'No'],
          ['Button board', 'Does the board get power?', 'Yes', 'No'],
          ['Signal light'],
        ],
      },
      {
        title: 'The wall clock stopped',
        story: 'It hangs in a hallway.',
        parts: [
          ['Battery', 'Does the battery read 1.5 V?', 'Yes', 'No'],
          ['Wire', 'Does power reach the motor?', 'Yes', 'No'],
          ['Clock motor'],
        ],
      },
    ],
  },
  {
    id: 'half',
    rule: 'When the parts and checks are all alike, check near the middle.',
    dead: 3,
    rows: [
      [null, 3, 12, 4],
      [0, 3, 12, 4],
      [1, 3, 12, 4],
      [2, 3, 12, null],
    ],
    forms: [
      {
        title: 'No sound on stage',
        story: 'Everything is plugged in, but the speaker is silent.',
        parts: [
          ['Microphone', 'Is there sound after the microphone?', 'Sound', 'Silence'],
          ['Mixer', 'Is there sound after the mixer?', 'Sound', 'Silence'],
          ['Amplifier', 'Is there sound after the amplifier?', 'Sound', 'Silence'],
          ['Speaker'],
        ],
      },
      {
        title: 'The sprinkler is dry',
        story: 'The water bill is paid, but the grass is brown.',
        parts: [
          ['Main valve', 'Is there water after the main valve?', 'Water', 'Dry'],
          ['Filter', 'Is there water after the filter?', 'Water', 'Dry'],
          ['Timer valve', 'Is there water after the timer valve?', 'Water', 'Dry'],
          ['Sprinkler'],
        ],
      },
    ],
  },
  {
    id: 'clue',
    rule: 'Something that shares a path with the broken part can be a fast clue.',
    dead: 4,
    rows: [
      [null, 4, 9, 5],
      [0, 4, 9, 5],
      [1, 1, 10, 1],
      [1, 3, 12, 5],
      [3, 3, 12, null],
    ],
    forms: [
      {
        title: 'The scooter will not move',
        story: 'It rolled home fine last night.',
        parts: [
          ['Battery', 'Does the battery read 36 V?', 'Yes', 'No'],
          ['Main fuse', 'Is there power after the fuse?', 'Yes', 'No'],
          ['Headlight', 'Does the headlight turn on?', 'It is bright', 'It is dark'],
          ['Throttle', 'Does the throttle send a signal?', 'Yes', 'No'],
          ['Motor'],
        ],
      },
      {
        title: 'The toy boat will not go',
        story: 'It worked at the lake last week.',
        parts: [
          ['Battery pack', 'Does the battery pack read 6 V?', 'Yes', 'No'],
          ['Switch', 'Is there power after the switch?', 'Yes', 'No'],
          ['Cabin light', 'Does the cabin light glow?', 'It glows', 'It is dark'],
          ['Speed control', 'Does the speed control put out power?', 'Yes', 'No'],
          ['Propeller motor'],
        ],
      },
    ],
  },
  {
    id: 'fast-uneven',
    rule: 'A fast check that splits badly can beat a slow one that splits in half.',
    dead: 4,
    rows: [
      [null, 2, 9, 12],
      [0, 2, 9, 12],
      [1, 2, 9, 12],
      [2, 2, 9, 1],
      [3, 4, 9, null],
    ],
    forms: [
      {
        title: 'The drone screen is black',
        story: 'The camera is behind twelve tiny screws.',
        parts: [
          ['Camera', 'Take it apart: does the camera work?', 'Yes', 'No'],
          ['Camera cable', 'Take it apart: is there video here?', 'Yes', 'No'],
          ['Transmitter', 'Take it apart: does it send video?', 'Yes', 'No'],
          ['Receiver', 'Does the receiver light blink?', 'It blinks', 'It is off'],
          ['Screen'],
        ],
      },
      {
        title: 'No water at the garden tap',
        story: 'Most of the pipe is under the lawn.',
        parts: [
          ['Street valve', 'Dig: is there water after the valve?', 'Water', 'Dry'],
          ['Long pipe', 'Dig: is there water after the long pipe?', 'Water', 'Dry'],
          ['Garden valve', 'Dig: is there water after this valve?', 'Water', 'Dry'],
          ['Short pipe', 'Unscrew the tap: does water come out?', 'Water', 'Dry'],
          ['Tap'],
        ],
      },
    ],
  },
  {
    id: 'known',
    rule: 'Use what you already know. A cleared part stays cleared.',
    dead: 4,
    done: 2,
    rows: [
      [null, 9, 2, 1],
      [0, 4, 6, 1],
      [1, 3, 8, 1],
      [2, 4, 14, 2],
      [3, 3, 12, null],
    ],
    forms: [
      {
        title: 'The phone will not charge',
        story: 'Someone already checked the port, and it gets power.',
        parts: [
          ['Power bank', 'Does the power bank light up?', 'Yes', 'No'],
          ['Cable', 'Does the cable charge another phone?', 'Yes', 'No'],
          ['Charging port', 'Does the port get 5 V?', 'It gets 5 V', 'It gets 0 V'],
          ['Charging chip', 'Does the chip pass power on?', 'Yes', 'No'],
          ['Phone battery'],
        ],
      },
      {
        title: 'The doorbell is silent',
        story: 'Someone already pressed the button, and the chime box blinked.',
        parts: [
          ['Button battery', 'Is the button battery good?', 'Yes', 'No'],
          ['Button', 'Does the button click and light up?', 'Yes', 'No'],
          ['Radio link', 'Does the chime box blink?', 'It blinks', 'It stays dark'],
          ['Sound board', 'Does the board send out sound?', 'Yes', 'No'],
          ['Doorbell speaker'],
        ],
      },
    ],
  },
  {
    id: 'costly',
    rule: 'The most likely part is not always the one to replace first. Look at its minutes.',
    dead: 3,
    rows: [
      [null, 2, 6, 3],
      [0, 6, 30, 2],
      [1, 2, 6, 3],
      [2, 2, 8, null],
    ],
    forms: [
      {
        title: 'The e-bike has no boost',
        story: 'It pedals fine, but the motor never helps.',
        parts: [
          ['Key switch', 'Is there power after the key switch?', 'Yes', 'No'],
          ['Battery pack', 'Is there power after the battery pack?', 'Yes', 'No'],
          ['Motor cable', 'Does power reach the motor?', 'Yes', 'No'],
          ['Motor'],
        ],
      },
      {
        title: 'The claw machine is stuck',
        story: 'The lights are on, but the claw will not drop.',
        parts: [
          ['Drop button', 'Does the button send a signal?', 'Yes', 'No'],
          ['Control board', 'Does the board answer the button?', 'Yes', 'No'],
          ['Claw cable', 'Does the signal reach the claw?', 'Yes', 'No'],
          ['Claw motor'],
        ],
      },
    ],
  },
];

export interface Question {
  pair: Pair;
  c: Machine;
  /** Checks that were already run. */
  opening: Action[];
  /** The hidden fault. Only the opening readings use it, because one move ends the question. */
  fault: number;
}

/** One machine of a pair, as someone could have drawn it. Form 0 and form 1 differ only in words. */
export function drawingOf(pair: Pair, form: 0 | 1): Drawing {
  const story = pair.forms[form];
  const nameOf = (i: number): string => story.parts[i]?.[0] ?? '';
  return {
    title: story.title,
    story: story.story,
    deadPart: nameOf(pair.dead),
    wallPower: false,
    source: 'Made up for the checkup',
    parts: pair.rows.map(([fedBy, howOften, swapMin, checkMin], i) => {
      const [name = '', check, good, bad] = story.parts[i] ?? [];
      const words = check && good && bad ? { check, good, bad } : {};
      const from = fedBy === null ? null : nameOf(fedBy);
      return { name, fedBy: from, howOften, swapMin, checkMin, ...words };
    }),
  };
}

/** The playable machine, with the checks that someone already ran. */
export function question(pair: Pair, form: 0 | 1): Question {
  const c = buildCase(drawingOf(pair, form), `checkup-${pair.id}-${form}`);
  const done = c.tests.findIndex((t) => t.at === pair.done);
  return { pair, c, opening: done < 0 ? [] : [{ kind: 'test', i: done }], fault: pair.dead };
}
