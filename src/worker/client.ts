/**
 * client.ts
 * What it does: lets screens ask the background engine a question and wait for the answer.
 * Why it exists: a worker only sends messages. This matches each answer to its question by
 * number, so screens can simply write `await ask('study', aCase)`.
 */
import type { Jobs } from './jobs';

interface Reply {
  id: number;
  result?: unknown;
  error?: string;
}

interface Waiting {
  resolve: (x: unknown) => void;
  reject: (e: Error) => void;
}

const waiting = new Map<number, Waiting>();
let worker: Worker | null = null;
let nextId = 1;

function start(): Worker {
  const w = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (event: MessageEvent<Reply>) => {
    const { id, result, error } = event.data;
    const job = waiting.get(id);
    waiting.delete(id);
    if (error === undefined) job?.resolve(result);
    else job?.reject(new Error(error));
  };
  // If the worker itself breaks, tell everyone waiting, and start a new one next time.
  w.onerror = () => {
    waiting.forEach((job) => job.reject(new Error('The engine stopped.')));
    waiting.clear();
    worker = null;
  };
  return w;
}

/** Run a job in the background. */
export function ask<K extends keyof Jobs>(
  job: K,
  ...args: Parameters<Jobs[K]>
): Promise<ReturnType<Jobs[K]>> {
  worker ??= start();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve: resolve as (x: unknown) => void, reject });
    worker?.postMessage({ id, job, args });
  });
}
