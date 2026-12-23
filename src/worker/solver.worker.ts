/**
 * solver.worker.ts
 * What it does: runs the engine on a second thread.
 * Why it exists: a 12-part case can take a moment to solve. Doing it here means the screen
 * never freezes while it works.
 */
import { jobs, type Jobs } from './jobs';

interface Request {
  id: number;
  job: keyof Jobs;
  args: unknown[];
}

self.onmessage = (event: MessageEvent<Request>) => {
  const { id, job, args } = event.data;
  try {
    const run = jobs[job] as (...a: unknown[]) => unknown;
    self.postMessage({ id, result: run(...args) });
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : 'The engine stopped.' });
  }
};
