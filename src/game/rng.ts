/**
 * rng.ts
 * What it does: picks the hidden fault from a round number.
 * Why it exists: the same round number always hides the same fault, so a round can be
 * replayed, tested and shown to a judge. The pick happens before play, so the app cannot cheat.
 */
import type { Case } from '../engine/types';
import { has } from '../engine/solver';

/** A small, well-known random number generator (mulberry32). Same seed, same numbers. */
export function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Choose the broken part. A part with twice the weight is chosen twice as often. */
export function chooseFault(c: Pick<Case, 'parts' | 'start'>, seed: number): number {
  const suspects = c.parts.map((_, i) => i).filter((i) => has(c.start, i));
  const total = suspects.reduce((sum, i) => sum + (c.parts[i]?.prior ?? 0), 0);
  let ticket = randomFrom(seed)() * total;
  for (const i of suspects) {
    ticket -= c.parts[i]?.prior ?? 0;
    if (ticket < 0) return i;
  }
  return suspects[suspects.length - 1] ?? 0;
}

/** A fresh round number from 1000 to 9999, short enough to read out loud. */
export const newRoundNumber = (): number => 1000 + Math.floor(Math.random() * 9000);
