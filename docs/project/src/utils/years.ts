/** Years with a public/data/puzzles_<year>.json file, newest first. Add the new year here after generating its data. */
export const YEARS = [2027, 2026];

/** Today, or January 1 of the newest year if today's year has no data. */
export const defaultDate = (today = new Date()): Date =>
  YEARS.includes(today.getFullYear()) ? today : new Date(YEARS[0], 0, 1);
