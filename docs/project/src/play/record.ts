import { addDays, toIso } from '../utils/date';

/** What the player did on a date. */
export interface Solve {
  /** The best time without help. Null if it was only solved with help. */
  seconds: number | null;
  /** Whether it was solved without help on the day itself. Only that counts for the streak. */
  onDay: boolean;
}

/** By date, as YYYY-MM-DD. */
export type Solves = Record<string, Solve>;

export const addSolve = (solves: Solves, date: Date, seconds: number, helped: boolean, today = new Date()): Solves => {
  const key = toIso(date);
  const before = solves[key];
  if (helped) return before ? solves : { ...solves, [key]: { seconds: null, onDay: false } };
  return {
    ...solves,
    [key]: {
      seconds: Math.min(seconds, before?.seconds ?? Infinity),
      onDay: before?.onDay || key === toIso(today),
    },
  };
};

/** Days in a row up to today, or up to yesterday while today is not solved yet. */
export const streak = (solves: Solves, today = new Date()): number => {
  let day = solves[toIso(today)]?.onDay ? today : addDays(today, -1);
  let days = 0;
  while (solves[toIso(day)]?.onDay) {
    days++;
    day = addDays(day, -1);
  }
  return days;
};

export const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
};

export const readSolves = (stored: unknown): Solves =>
  Object.fromEntries(
    Object.entries((stored ?? {}) as Solves).filter(
      ([, solve]) => typeof solve?.onDay === 'boolean' && (solve.seconds === null || Number.isFinite(solve.seconds)),
    ),
  );
