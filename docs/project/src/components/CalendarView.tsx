import { useState, type ReactNode } from 'react';
import { countIndex } from '../solver/countAll';
import counts from '../solver/counts.json';
import type { Side } from '../solver/puzzle';
import type { Solves } from '../play/record';
import { addDays, toIso } from '../utils/date';

// From many solutions to few.
const LEVELS = ['Easiest', 'Easy', 'Medium', 'Hard', 'Hardest'];
const FIRST_YEAR = 1900;
const LAST_YEAR = 9999;

const countOn = (date: Date, side: Side) => counts[side][countIndex(date.getMonth(), date.getDate(), date.getDay())];

/** The limits that split all possible days into five equal groups, from many solutions to few. */
const limitsFor = (side: Side): number[] => {
  const sorted = [...counts[side]].sort((a, b) => b - a);
  return [1, 2, 3, 4].map((i) => sorted[Math.floor((sorted.length * i) / LEVELS.length)]);
};
const levelOf = (count: number, limits: number[]) => limits.filter((limit) => count < limit).length;

const describe = (count: number, level: number) =>
  count ? `${count.toLocaleString('en')} ${count === 1 ? 'way' : 'ways'}, ${LEVELS[level].toLowerCase()}` : 'can’t be solved this way up';

interface CalendarViewProps {
  date: Date;
  side: Side;
  sidePicker: ReactNode;
  solves: Solves;
  onPick: (date: Date) => void;
}

/** A year of days, coloured by how many solutions they have. */
export default function CalendarView({ date, side, sidePicker, solves, onPick }: CalendarViewProps) {
  const [year, setYear] = useState(date.getFullYear());
  const [pointed, setPointed] = useState<Date | null>(null);
  const limits = limitsFor(side);
  const chosen = toIso(date);
  const today = toIso(new Date());

  const days: Date[] = [];
  for (let day = new Date(year, 0, 1); day.getFullYear() === year; day = addDays(day, 1)) days.push(day);
  const hardest = days.filter((day) => countOn(day, side) > 0).sort((a, b) => countOn(a, side) - countOn(b, side)).slice(0, 5);

  const name = (day: Date) => day.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });
  const about = (day: Date) => {
    const count = countOn(day, side);
    return `${name(day)}: ${describe(count, levelOf(count, limits))}`;
  };

  return (
    <div className="grid min-w-0 gap-6 lg:col-span-2">
      <div className="grid gap-x-12 gap-y-5 lg:grid-cols-2">
        {sidePicker}
        <section>
          <h2 className="mb-2 text-lg font-bold">Hardest days of {year}</h2>
          <div className="flex flex-wrap gap-2">
            {hardest.map((day) => (
              <button key={toIso(day)} type="button" className="btn" onClick={() => onPick(day)}>
                {day.toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                <span className="ml-1.5 text-soft">{countOn(day, side)} {countOn(day, side) === 1 ? 'way' : 'ways'}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" className="btn" aria-label="Previous year" disabled={year <= FIRST_YEAR} onClick={() => setYear(year - 1)}>‹</button>
          <span className="text-xl font-bold tabular-nums" aria-live="polite">{year}</span>
          <button type="button" className="btn" aria-label="Next year" disabled={year >= LAST_YEAR} onClick={() => setYear(year + 1)}>›</button>
          {year === date.getFullYear() && (
            // On a phone the months are in one long column.
            <button
              type="button"
              className="btn sm:hidden"
              onClick={() => document.getElementById(`month-${date.getMonth()}`)?.scrollIntoView()}
            >
              Go to {date.toLocaleDateString('en', { month: 'long' })}
            </button>
          )}
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-label="Colours">
          {LEVELS.map((label, i) => (
            <li key={label} className="flex items-center gap-1.5"><span className={`level-${i} h-4 w-4 rounded`} />{label}</li>
          ))}
          <li className="flex items-center gap-1.5"><span className="level-none h-4 w-4 rounded" />No solution</li>
          <li className="flex items-center gap-1.5"><span aria-hidden>✓</span>Solved in Play</li>
        </ul>
      </div>

      {/* Room for two lines on a phone. Otherwise the days would move while one is being tapped. */}
      <p className="min-h-12 text-soft sm:min-h-6">{pointed ? about(pointed) : 'Fewer solutions make a harder day. Choose a day to open it.'}</p>

      <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 12 }, (_, month) => {
          const monthName = new Date(year, month, 1).toLocaleDateString('en', { month: 'long' });
          return (
            <section key={month} id={`month-${month}`} aria-label={monthName}>
              <h2 className="mb-2 font-bold">{monthName}</h2>
              <div className="grid grid-cols-7 gap-0.5 text-center text-sm">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day} className="pb-1 text-soft" aria-hidden>{day}</span>)}
                {days.filter((day) => day.getMonth() === month).map((day) => {
                  const iso = toIso(day);
                  const count = countOn(day, side);
                  const isSolved = iso in solves;
                  return (
                    <button
                      key={iso}
                      type="button"
                      style={day.getDate() === 1 ? { gridColumnStart: day.getDay() + 1 } : undefined}
                      className={`relative aspect-square rounded text-base font-medium ${count ? `level-${levelOf(count, limits)}` : 'level-none'} ${
                        iso === chosen ? 'z-[1] ring-2 ring-ink ring-offset-2 ring-offset-page' : ''} ${iso === today ? '!font-bold underline' : ''}`}
                      aria-label={`${about(day)}${isSolved ? ', solved' : ''}`}
                      aria-current={iso === today ? 'date' : undefined}
                      onClick={() => onPick(day)}
                      onPointerEnter={() => setPointed(day)}
                      onPointerLeave={() => setPointed(null)}
                      onFocus={() => setPointed(day)}
                      onBlur={() => setPointed(null)}
                    >
                      {day.getDate()}
                      {isSolved && <span className="absolute right-0.5 top-0 text-[11px] leading-tight" aria-hidden>✓</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
