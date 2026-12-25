import { useEffect, useState } from 'react';

/** State that is kept in this browser. `read` checks a stored value and returns undefined if it cannot be used. */
export function useStored<T>(key: string, initial: T, read: (stored: unknown) => T | undefined) {
  const [value, setValue] = useState<T>(() => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? 'null')) ?? initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be blocked or full. The value then lasts until the page is closed.
    }
  }, [key, value]);

  return [value, setValue] as const;
}
