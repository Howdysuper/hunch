/**
 * machines/index.ts
 * What it does: lists the whole machine for each ready case, and builds the one you ask for. It
 * stands at the back of the bench, broken, the whole time. When you fix it, the camera looks up
 * and it runs.
 * Why it exists: this is the reward. No points or badges: the thing you fixed works again.
 *
 * There is one file for each machine.
 */
import * as T from 'three';
import { fuse } from '../shapes';
import { coffee } from './coffee';
import { greenhouse } from './greenhouse';
import { laptop } from './laptop';
import { lights } from './lights';
import { printer } from './printer';
import { program } from './program';
import { robot } from './robot';
import { vacuum } from './vacuum';

export interface Machine3D {
  build: (g: T.Group) => void;
  /** How dark the room gets, from 0 to 1. Machines that give off light need a dark room. */
  dark: number;
  /** How high the camera looks, and how many units fit from the top of the view to the bottom. */
  high: number;
  tall: number;
}

export const MACHINES: Record<string, Machine3D> = {
  // dark: 0 to 1. high: how high the camera looks, in bench units. tall: how many units fit in the view.
  lights: { build: lights, dark: 0.72, high: 2.3, tall: 6.6 },
  coffee: { build: coffee, dark: 0.28, high: 2.5, tall: 7.4 },
  laptop: { build: laptop, dark: 0.3, high: 1.5, tall: 5.4 },
  robot: { build: robot, dark: 0.2, high: 1.8, tall: 6 },
  printer: { build: printer, dark: 0.22, high: 3.1, tall: 8.2 },
  program: { build: program, dark: 0.45, high: 1.8, tall: 6 },
  vacuum: { build: vacuum, dark: 0.15, high: 1.9, tall: 6 },
  greenhouse: { build: greenhouse, dark: 0.15, high: 1.9, tall: 6 },
};

/** Build the machine for a case, or give null if nobody has modeled it. */
export function makeMachine(id: string): T.Group | null {
  const recipe = MACHINES[id];
  if (!recipe) return null;
  const g = new T.Group();
  recipe.build(g);
  fuse(g);
  return g;
}
