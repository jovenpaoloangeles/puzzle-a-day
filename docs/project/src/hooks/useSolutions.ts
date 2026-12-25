import { useEffect, useState } from 'react';
import type { SolveReply, SolveRequest } from '../solver/worker';

// By the request. The year is not in it, because only the month, day and weekday matter.
const cache = new Map<string, SolveReply>();
const MAX_CACHED = 50;

export interface Solutions {
  /** Null while the solver runs, and after it failed. */
  result: SolveReply | null;
  failed: boolean;
}

/** Runs the solver in a web worker, so that the page stays responsive. Does nothing while the request is null. */
export function useSolutions(request: SolveRequest | null): Solutions {
  const key = request && JSON.stringify(request);
  const [done, setDone] = useState<{ key: string; failed: boolean } | null>(null);

  useEffect(() => {
    if (!key || cache.has(key)) return;
    const worker = new Worker(new URL('../solver/worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<SolveReply>) => {
      const [oldest] = cache.keys();
      if (cache.size >= MAX_CACHED) cache.delete(oldest);
      cache.set(key, data);
      setDone({ key, failed: false });
      worker.terminate();
    };
    worker.onerror = () => setDone({ key, failed: true });
    worker.postMessage(JSON.parse(key));
    // Drops the work for a request that the user has already moved on from.
    return () => worker.terminate();
  }, [key]);

  const result = (key && cache.get(key)) || null;
  return { result, failed: !result && done?.key === key && done.failed };
}
