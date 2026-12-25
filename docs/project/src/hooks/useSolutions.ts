import { useEffect, useState } from 'react';
import { openSquares, type Side } from '../solver/puzzle';
import type { Result } from '../solver/solver';
import type { SolveRequest } from '../solver/worker';

// The year does not matter, only the month, day and weekday.
const cache = new Map<string, Result>();

export interface Solutions {
  /** Null while the solver runs, and after it failed. */
  result: Result | null;
  failed: boolean;
}

/** Solves a date in a web worker, so that the page stays responsive. */
export function useSolutions(date: Date, side: Side): Solutions {
  const open = openSquares(date).join();
  const key = `${side} ${open}`;
  const [done, setDone] = useState<{ key: string; failed: boolean } | null>(null);

  useEffect(() => {
    if (cache.has(key)) return;
    const worker = new Worker(new URL('../solver/worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Result>) => {
      cache.set(key, data);
      setDone({ key, failed: false });
      worker.terminate();
    };
    worker.onerror = () => setDone({ key, failed: true });
    worker.postMessage({ open: open.split(',').map(Number), side } satisfies SolveRequest);
    // Drops the work for a date that the user has already left.
    return () => worker.terminate();
  }, [key, open, side]);

  const result = cache.get(key) ?? null;
  return { result, failed: !result && done?.key === key && done.failed };
}
