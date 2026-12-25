import { useState } from 'react';
import Board from './components/Board';
import DateNav from './components/DateNav';
import PieceTray from './components/PieceTray';
import SidePicker from './components/SidePicker';
import { useHashDate } from './hooks/useHashDate';
import { useSolutions } from './hooks/useSolutions';
import { PIECES, type Side } from './solver/puzzle';
import { toIso } from './utils/date';

const ALL = PIECES.map((_, i) => i);
// Hints start with the long pieces, which are the hardest to fit in late.
const HINT_ORDER = [8, 0, 5, 1, 2, 3, 4, 7, 9, 6];

const SIDE_KEY = 'side';
const savedSide = (): Side => {
  try {
    const side = localStorage.getItem(SIDE_KEY);
    if (side === 'rough' || side === 'smooth') return side;
  } catch {
    // Storage can be blocked. The choice is then not remembered.
  }
  return 'either';
};

interface View {
  /** The puzzle this view belongs to. For another puzzle it starts afresh. */
  puzzle: string;
  index: number;
  shown: ReadonlySet<number>;
}

export default function App() {
  const [date, setDate] = useHashDate();
  const [side, setSide] = useState(savedSide);
  const { result, failed } = useSolutions(date, side);

  const puzzle = `${toIso(date)} ${side}`;
  const [view, setView] = useState<View>({ puzzle, index: 0, shown: new Set() });
  const { index, shown } = view.puzzle === puzzle ? view : { index: 0, shown: new Set<number>() };
  const show = (pieces: Iterable<number>) => setView({ puzzle, index, shown: new Set(pieces) });

  const chooseSide = (next: Side) => {
    setSide(next);
    try {
      localStorage.setItem(SIDE_KEY, next);
    } catch {
      // See savedSide.
    }
  };

  const toggle = (piece: number) =>
    show(shown.has(piece) ? [...shown].filter((i) => i !== piece) : [...shown, piece]);

  const hint = () => {
    const next = HINT_ORDER.find((i) => !shown.has(i));
    if (next !== undefined) show([...shown, next]);
  };

  // The shown pieces lie elsewhere in another solution, so only a full board stays shown.
  const browse = (step: number) =>
    setView({ puzzle, index: index + step, shown: shown.size === ALL.length ? shown : new Set() });

  const solution = result?.solutions[index];
  const available = result?.solutions.length ?? 0;
  const toFlip = side === 'either' && solution
    ? ALL.filter((i) => shown.has(i) && solution[i].flipped).map((i) => PIECES[i].name)
    : [];

  let status = 'Solving…';
  let note = '';
  if (failed) {
    status = 'The solver could not start';
    note = 'Reload the page to try again.';
  } else if (result?.total === 0) {
    status = 'This day can’t be solved this way up';
    note = 'Choose “Either side” and flip some pieces over.';
  } else if (result) {
    status = `${result.total.toLocaleString('en')} ${result.total === 1 ? 'way' : 'ways'} to solve this day`;
    note = shown.size
      ? `${shown.size} of ${ALL.length} pieces shown.${toFlip.length ? ` Smooth side up: ${toFlip.join(', ')}.` : ''}`
      : 'Nothing shown yet. Take a hint when you need one.';
  }

  return (
    <main className="mx-auto grid max-w-[1080px] gap-x-12 gap-y-5 px-4 pb-10 pt-5 lg:grid-cols-[1.15fr_1fr] lg:pt-9">
      <header className="flex flex-wrap items-center justify-between gap-3.5 lg:col-span-2">
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
          {date.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </h1>
        <DateNav date={date} onChange={setDate} />
      </header>

      <div className="min-w-0">
        {/* A new board for each puzzle and solution, so that the pieces fade in again. */}
        <Board key={`${puzzle} ${index}`} date={date} solution={solution} shown={shown} />
      </div>

      <div className="grid min-w-0 content-start gap-5">
        <section>
          <h2 id="side-title" className="mb-2 text-lg font-bold">Which way up are your pieces?</h2>
          <SidePicker side={side} onChange={chooseSide} />
        </section>

        <div aria-live="polite">
          <p className="font-medium">{status}</p>
          <p className="min-h-6 text-soft">{note}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-main" disabled={!solution || shown.size === ALL.length} onClick={hint}>
            Show one piece
          </button>
          <button type="button" className="btn" disabled={!solution || shown.size === ALL.length} onClick={() => show(ALL)}>
            Show all
          </button>
          <button type="button" className="btn" disabled={!shown.size} onClick={() => show([])}>Start over</button>
        </div>

        <section>
          <h2 className="mb-2 text-lg font-bold">Or tap the piece you’re stuck on</h2>
          <PieceTray side={side} shown={shown} disabled={!solution} onToggle={toggle} />
        </section>

        {result && available > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" className="btn" aria-label="Previous solution" disabled={index === 0} onClick={() => browse(-1)}>‹</button>
            <span>
              Solution {index + 1} of {available < result.total ? `the first ${available}` : available}
            </span>
            <button type="button" className="btn" aria-label="Next solution" disabled={index === available - 1} onClick={() => browse(1)}>›</button>
          </div>
        )}
      </div>
    </main>
  );
}
