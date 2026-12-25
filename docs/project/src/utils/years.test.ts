import { describe, it, expect } from 'vitest';
import type { DailyData } from '../contexts/PuzzleDataContext';
import { YEARS, defaultDate } from './years';

const files = import.meta.glob<Record<string, DailyData>>('../../public/data/puzzles_*.json', { eager: true, import: 'default' });
const load = (year: number) => files[`../../public/data/puzzles_${year}.json`];

describe('years', () => {
  it.each(YEARS)('%i has a board for December 31', (year) => {
    expect(load(year)[`${year}-12-31`].main_solution.emoji_board).toHaveLength(8);
  });

  it('has a board for every day of 2027', () => {
    const days = Object.values(load(2027));
    expect(days).toHaveLength(365);
    expect(days.filter((d) => d.main_solution.emoji_board?.length !== 8)).toEqual([]);
  });

  it('opens on today, or on a day with data when the year has none', () => {
    const today = new Date(2027, 0, 1);
    expect(defaultDate(today)).toBe(today);
    expect(defaultDate(new Date(2040, 5, 5))).toEqual(new Date(YEARS[0], 0, 1));
  });
});
