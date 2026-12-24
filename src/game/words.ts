/**
 * words.ts
 * What it does: turns numbers into short, consistent text.
 * Why it exists: the review quotes many numbers, and tests check that each one is right. Using
 * one function for each kind of number means there is one place to get it right.
 */

/** 5 → "5 min", 1.04 → "1.0 min", 0.02 → "less than 0.1 min". */
export function minutes(n: number): string {
  if (n > 0 && n < 0.05) return 'less than 0.1 min';
  return `${Math.abs(n - Math.round(n)) < 1e-9 ? Math.round(n) : n.toFixed(1)} min`;
}

/** 0.333 → "33%". */
export const percent = (x: number): string => `${Math.round(x * 100)}%`;

/** 0.33 → "a 33% chance", 0.8 → "an 80% chance". */
export const chanceOf = (x: number): string =>
  `${/^(8|11%|18%)/.test(percent(x)) ? 'an' : 'a'} ${percent(x)} chance`;

/** (1, "suspect") → "1 suspect", (4, "suspect") → "4 suspects". */
export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
