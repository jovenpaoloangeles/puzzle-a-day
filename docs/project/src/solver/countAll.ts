import { SQUARES, type Side } from './puzzle';
import { HALF, candidates } from './solver';

const MONTHS = 12;
const DAYS = 31;
const WEEKDAYS = 7;

/** Where a date stands in the list that countAll returns. Weekdays start at Sunday, 0. */
export const countIndex = (month: number, day: number, weekday: number): number =>
  (month * DAYS + day - 1) * WEEKDAYS + weekday;

/**
 * Counts the solutions for every month, day and weekday in one search, which is far faster than
 * solving each date: the search also chooses which month, day and weekday to leave open.
 */
export function countAll(side: Side): number[] {
  const bySquare = candidates(side);
  const counts = new Array<number>(MONTHS * DAYS * WEEKDAYS).fill(0);

  const fill = (from: number, low: number, high: number, used: number, month: number, day: number, weekday: number) => {
    let square = from;
    while (square < SQUARES.length && (square < HALF ? (low >> square) & 1 : (high >> (square - HALF)) & 1)) square++;
    // Past the months, one must have been left open. The same goes for the days.
    if ((square >= MONTHS && month < 0) || (square >= MONTHS + DAYS && day < 0)) return;
    if (square === SQUARES.length) {
      if (weekday >= 0) counts[countIndex(month, day + 1, weekday)]++;
      return;
    }
    if (square < MONTHS) {
      if (month < 0) fill(square + 1, low, high, used, square, day, weekday);
    } else if (square < MONTHS + DAYS) {
      if (day < 0) fill(square + 1, low, high, used, month, square - MONTHS, weekday);
    } else if (weekday < 0) {
      fill(square + 1, low, high, used, month, day, square - MONTHS - DAYS);
    }
    for (const c of bySquare[square]) {
      if (used & (1 << c.piece) || low & c.low || high & c.high) continue;
      fill(square + 1, low | c.low, high | c.high, used | (1 << c.piece), month, day, weekday);
    }
  };

  fill(0, 0, 0, 0, -1, -1, -1);
  return counts;
}
