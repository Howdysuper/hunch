/**
 * db.ts
 * What it does: everything Hunch saves, on this device only (IndexedDB, through Dexie).
 * Why it exists: there is no server and no account, so nothing here ever leaves the device
 * unless someone shares it. Nicknames or codes only, never names.
 */
import Dexie, { type EntityTable } from 'dexie';
import type { Drawing } from '../builder/buildCase';
import type { Habit } from '../engine/types';
import type { Checkup } from '../game/checkup';
import type { HabitMove } from '../game/habits';
import type { ClassResult } from './classCodes';

/** A case someone built or opened on this device. */
export interface SavedCase {
  id: string;
  drawing: Drawing;
  savedAt: number;
}

/** One finished round. */
export interface SavedRound {
  id?: number;
  at: number;
  caseId: string;
  title: string;
  score: number;
  minutes: number;
  perfect: number;
  moves: HabitMove[];
}

/** A class a teacher made. */
export interface SavedClass {
  code: string;
  drawing: Drawing;
  madeAt: number;
}

class HunchDb extends Dexie {
  cases!: EntityTable<SavedCase, 'id'>;
  rounds!: EntityTable<SavedRound, 'id'>;
  classes!: EntityTable<SavedClass, 'code'>;
  results!: EntityTable<ClassResult, 'id'>;
  checkups!: EntityTable<Checkup, 'id'>;

  constructor() {
    super('hunch');
    this.version(1).stores({
      cases: 'id, savedAt',
      rounds: '++id, at, caseId',
      classes: 'code, madeAt',
      results: 'id, code, at',
    });
    // Version 2 only adds a table, so everything saved by version 1 stays as it was.
    this.version(2).stores({ checkups: 'id, at' });
  }
}

export const db = new HunchDb();

/** Every move from recent rounds, oldest first, for the habit totals. */
export async function recentMoves(): Promise<HabitMove[]> {
  const rounds = await db.rounds.orderBy('at').reverse().limit(20).toArray();
  return rounds.reverse().flatMap((r) => r.moves);
}

/** Best decision score so far for each case. */
export async function bestScores(): Promise<Map<string, number>> {
  const best = new Map<string, number>();
  await db.rounds.each((r) => {
    best.set(r.caseId, Math.max(r.score, best.get(r.caseId) ?? 0));
  });
  return best;
}

/** Erase everything Hunch has saved. The screen asks first. */
export async function deleteEverything(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
}

export type HabitTotals = Record<Habit, number>;
