import { Suspense, lazy, useCallback } from 'react';
import DateNav from './components/DateNav';
import HintView from './components/HintView';
import PlayView from './components/PlayView';
import Segments from './components/Segments';
import SidePicker from './components/SidePicker';
import { useHashDate } from './hooks/useHashDate';
import { useStored } from './hooks/useStored';
import { newGame, readGames, type Game } from './play/game';
import { addSolve, readSolves } from './play/record';
import type { Side } from './solver/puzzle';
import { toIso } from './utils/date';

// It brings the solution counts for every date.
const CalendarView = lazy(() => import('./components/CalendarView'));

const VIEWS = [
  { value: 'hints', label: 'Hints' },
  { value: 'play', label: 'Play' },
  { value: 'calendar', label: 'Calendar' },
] as const;
type View = (typeof VIEWS)[number]['value'];

const SIDES: Side[] = ['rough', 'either', 'smooth'];
const readSide = (stored: unknown) => SIDES.find((side) => side === stored);
const readView = (stored: unknown) => VIEWS.find(({ value }) => value === stored)?.value;

const MAX_GAMES = 20;

export default function App() {
  const [date, setDate] = useHashDate();
  const [side, setSide] = useStored<Side>('side', 'either', readSide);
  const [view, setView] = useStored<View>('view', 'hints', readView);
  const [games, setGames] = useStored('games', {}, readGames);
  const [solves, setSolves] = useStored('solves', {}, readSolves);

  const puzzle = `${toIso(date)} ${side}`;
  const updateGame = useCallback((update: (game: Game) => Game) => {
    setGames(({ [puzzle]: game = newGame(side), ...others }) =>
      // The latest game goes last, and the oldest are dropped.
      Object.fromEntries([...Object.entries(others), [puzzle, update(game)] as const].slice(-MAX_GAMES)));
  }, [puzzle, side, setGames]);

  const sidePicker = <SidePicker side={side} onChange={setSide} />;

  return (
    <main className="mx-auto grid max-w-[1080px] gap-x-12 gap-y-5 px-4 pb-10 pt-5 lg:grid-cols-[1.15fr_1fr] lg:pt-9">
      <header className="grid gap-4 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            {date.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </h1>
          <DateNav date={date} onChange={setDate} />
        </div>
        <div className="sm:max-w-sm">
          <Segments label="View" options={VIEWS} value={view} onChange={setView} />
        </div>
      </header>

      {view === 'hints' && <HintView key={puzzle} date={date} side={side} sidePicker={sidePicker} />}
      {view === 'play' && (
        <PlayView
          key={puzzle}
          date={date}
          side={side}
          sidePicker={sidePicker}
          game={games[puzzle] ?? newGame(side)}
          onChange={updateGame}
          onSolved={({ seconds, helped }) => setSolves((before) => addSolve(before, date, seconds, helped))}
          solves={solves}
        />
      )}
      {view === 'calendar' && (
        <Suspense fallback={<p>Loading…</p>}>
          <CalendarView
            key={date.getFullYear()}
            date={date}
            side={side}
            sidePicker={sidePicker}
            solves={solves}
            onPick={(day) => {
              setDate(day);
              setView('play');
              window.scrollTo({ top: 0 });
            }}
          />
        </Suspense>
      )}
    </main>
  );
}
