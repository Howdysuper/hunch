/**
 * habits.ts
 * What it does: names the four habits, and adds up which one costs you the most.
 * Why it exists: one bad move is an accident. The same kind of bad move over twenty moves is a
 * habit, and Hunch can suggest a case that practices it.
 */
import type { Habit } from '../engine/types';
import { biggest } from './review';

/** The words shown for each habit, and the one idea that fixes it. */
export const HABITS: Record<Habit, { name: string; idea: string }> = {
  'swapped-too-early': {
    name: 'Replacing before testing',
    idea: 'Test before you spend. A quick check often beats a likely part.',
  },
  'already-knew': {
    name: 'Asking what you already know',
    idea: 'Use what you have seen. If a check can only read one way, skip it.',
  },
  'weak-split': {
    name: 'Weak checks',
    idea: 'Split the suspects, but watch the clock. A fast, uneven split can win.',
  },
  'ruled-out-part': {
    name: 'Forgetting what is cleared',
    idea: 'Keep a suspect list. A cleared part stays cleared.',
  },
};

/** How far back the app looks. */
export const RECENT_MOVES = 20;

/** The part of a move that habits need. */
export interface HabitMove {
  tag: Habit | 'none';
  lost: number;
}

/** Minutes lost to each habit over the most recent moves (list is oldest first). */
export function recentHabits(moves: readonly HabitMove[]): Record<Habit, number> {
  const totals = {
    'swapped-too-early': 0,
    'already-knew': 0,
    'weak-split': 0,
    'ruled-out-part': 0,
  };
  for (const m of moves.slice(-RECENT_MOVES)) if (m.tag !== 'none') totals[m.tag] += m.lost;
  return totals;
}

/** The habit to practice next, or null if there is nothing to fix. */
export const weakestHabit = (moves: readonly HabitMove[]): Habit | null =>
  biggest(recentHabits(moves));
