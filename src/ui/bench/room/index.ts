/**
 * room/index.ts
 * What it does: is the workshop around the parts: an oak bench, a repair mat, tools and daylight.
 * Why it exists: so that the rest of the app can ask for the room without knowing how it is split
 * up.
 */

export { clutter } from './clutter';
export { Daylight } from './light';
export { addBench, addMat, MAT } from './table';
export { addWall } from './wall';
