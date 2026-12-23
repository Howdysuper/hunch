/**
 * sources.ts
 * What it does: turns "play the robot case" or "play lesson 2" into something playable.
 * Why it exists: ready cases, lessons and class cases all start the same way after this.
 */
import { buildCase, type Machine } from '../builder/buildCase';
import { playable, readyCase, READY_CASES } from '../cases';
import { lessonById, LESSONS } from '../cases/lessons';
import type { Action } from '../engine/types';
import type { Source } from './round';

export interface Start {
  c: Machine;
  source: Source;
  fault?: number;
  opening?: Action[];
}

export function startReady(id: string | null): Start {
  const ready = readyCase(id) ?? READY_CASES[0];
  if (!ready) throw new Error('There are no ready cases.');
  return { c: playable(ready), source: { kind: 'ready', id: ready.id } };
}

export function startLesson(id: string | null): Start | null {
  const lesson = lessonById(id);
  if (!lesson) return null;
  const c = buildCase(lesson.drawing, `lesson-${lesson.id}`);
  const opening = lesson.opening.map((name): Action => {
    return { kind: 'test', i: c.tests.findIndex((t) => c.parts[t.at]?.name === name) };
  });
  return {
    c,
    source: { kind: 'lesson', id: lesson.id },
    fault: c.parts.findIndex((p) => p.name === lesson.fault),
    opening,
  };
}

/** The case or lesson after this one, or null at the end of the list. */
export function nextAfter(source: Source): { case: string } | { lesson: string } | null {
  if (source.kind === 'ready') {
    const next = READY_CASES[READY_CASES.findIndex((r) => r.id === source.id) + 1];
    return next ? { case: next.id } : null;
  }
  if (source.kind === 'lesson') {
    const next = LESSONS[LESSONS.findIndex((l) => l.id === source.id) + 1];
    return next ? { lesson: next.id } : null;
  }
  return null;
}
