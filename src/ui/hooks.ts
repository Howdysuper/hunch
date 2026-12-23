/**
 * hooks.ts
 * What it does: small helpers that connect React to the browser, storage and the engine.
 * Why it exists: screens stay short when the waiting and measuring happens here.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { liveQuery } from 'dexie';
import type { Case } from '../engine/types';
import { ask } from '../worker/client';
import type { Study } from '../worker/jobs';

/** The width of an element, kept up to date. */
export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  // A layout effect runs before the browser paints, so nobody sees an empty board.
  useLayoutEffect(() => {
    if (!ref.current) return;
    setWidth(Math.floor(ref.current.getBoundingClientRect().width));
    const watcher = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.floor(entry.contentRect.width));
    });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);
  return [ref, width];
}

/** Read from the database, and read again whenever it changes. `query` must be stable. */
export function useSaved<T>(query: () => Promise<T>, first: T): T {
  const [value, setValue] = useState(first);
  useEffect(() => {
    const watching = liveQuery(query).subscribe({ next: setValue, error: () => undefined });
    return () => watching.unsubscribe();
  }, [query]);
  return value;
}

/** Study a case in the background. Gives null until the answer is ready. */
export function useStudy(c: Case | null): Study | null {
  const [answer, setAnswer] = useState<{ c: Case; study: Study } | null>(null);
  useEffect(() => {
    if (!c) return;
    let current = true;
    ask('study', c)
      .then((study) => {
        if (current) setAnswer({ c, study });
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [c]);
  return answer && answer.c === c ? answer.study : null; // never show an old answer
}
