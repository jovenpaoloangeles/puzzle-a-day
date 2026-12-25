import { describe, expect, it } from 'vitest';
import { addDays, fromIso, toIso } from './date';

describe('dates', () => {
  it('reads and writes local dates', () => {
    expect(fromIso('2026-12-25')).toEqual(new Date(2026, 11, 25));
    expect(toIso(new Date(2027, 0, 3))).toBe('2027-01-03');
  });

  it.each(['', 'today', '2026-02-30', '2026-13-01', '0002-12-25', '2026-1-1'])('rejects %j', (text) => {
    expect(fromIso(text)).toBeNull();
  });

  it('steps over the end of a year', () => {
    expect(addDays(new Date(2026, 11, 31), 1)).toEqual(new Date(2027, 0, 1));
  });
});
