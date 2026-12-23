# src/worker: keeping the screen smooth

A browser tab does one thing at a time. If the engine took a tenth of a second there, buttons would freeze for that long. A **worker** is a second lane that runs beside the page.

| File               | What it does                                                 |
| ------------------ | ------------------------------------------------------------ |
| `jobs.ts`          | The two questions a screen can ask: `study` and `review`.    |
| `solver.worker.ts` | Runs in the second lane. It does a job and sends the answer. |
| `client.ts`        | Sends the question and hands back the right answer.          |

The two lanes can only send messages. Two questions may be in the air at once, so `client.ts` gives each one a number, like an order number at a restaurant. The answer comes back with the same number.

If the worker crashes, everyone waiting is told, and the next question starts a new one.
