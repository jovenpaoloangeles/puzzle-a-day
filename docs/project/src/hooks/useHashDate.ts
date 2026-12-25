import { useCallback, useEffect, useState } from 'react';
import { fromIso, toIso } from '../utils/date';

const readHash = () => fromIso(window.location.hash.slice(1)) ?? new Date();

/**
 * The chosen date, kept in the address as #YYYY-MM-DD so that it can be shared.
 * Without one it is today, so a bookmark of the plain address always opens today.
 */
export function useHashDate() {
  const [date, setDate] = useState(readHash);

  useEffect(() => {
    const update = () => setDate(readHash());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  /** Pass null for today. */
  const choose = useCallback((next: Date | null) => {
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', next ? `#${toIso(next)}` : pathname + search);
    setDate(next ?? new Date());
  }, []);

  return [date, choose] as const;
}
