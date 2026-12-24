/**
 * scene/index.ts
 * What it does: the front door of the bench. It places the parts, moves them when you learn
 * something, and decides when to draw.
 * Why it exists: it turns "who is still a suspect" into a picture.
 *
 * Doubt pulls the machine apart. Evidence puts it back together. A suspect floats above its foam
 * and leaves a bright hole in its own shape. A cleared part drops in and fills the hole.
 */
export { Bench } from './bench';
export { TIMING } from './timing';
export type { Drawn, Follow, Frame, Told } from './types';
