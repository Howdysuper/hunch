/**
 * scene/timing.ts
 * What it does: how long the movements on the bench take, in seconds.
 * Why it exists: timing is what makes cause and effect easy to see, so it is kept in one place.
 */

/** Seconds. The probe lands first, then parts move: cause, then effect. */
export const TIMING = { probe: 0.24, settle: 0.62, ripple: 0.07, swap: 1.05, alive: 1.1 };

/** After a repair, the machine runs for this many seconds. Then it stops, to save the battery. */
export const RUNS_FOR = 16;
/** Current runs along the wires for this long after you point at a check. */
export const FLOWS_FOR = 4;
/** Seconds for a part to turn and show itself when you point at it. */
export const HOVER_SECONDS = 0.4;
