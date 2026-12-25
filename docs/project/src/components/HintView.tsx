import { useState, type ReactNode } from 'react';
import { useSolutions } from '../hooks/useSolutions';
import { HINT_ORDER, LABELS, PIECES, SQUARES, mirror, openSquares, type Side } from '../solver/puzzle';
import Board from './Board';
import PieceShape from './PieceShape';
import PieceTray from './PieceTray';

const ALL = PIECES.map((_, i) => i);

interface HintViewProps {
  date: Date;
  side: Side;
  sidePicker: ReactNode;
}

/** Shows the solution piece by piece. Give it a key for each puzzle, so that every puzzle starts hidden. */
export default function HintView({ date, side, sidePicker }: HintViewProps) {
  const open = openSquares(date);
  const { result, failed } = useSolutions({ open, side, fixed: [] });
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState<readonly number[]>([]);

  const solution = result?.solutions[index];
  const available = result?.solutions.length ?? 0;
  const allShown = shown.length === ALL.length;

  const toggle = (piece: number) =>
    setShown(shown.includes(piece) ? shown.filter((i) => i !== piece) : [...shown, piece]);

  const hint = () => {
    const next = HINT_ORDER.find((i) => !shown.includes(i));
    if (next !== undefined) setShown([...shown, next]);
  };

  const browse = (step: number) => {
    setIndex(index + step);
    // The shown pieces lie elsewhere in another solution, so only a full board stays shown.
    if (!allShown) setShown([]);
  };

  const toFlip = side === 'either' && solution
    ? ALL.filter((i) => shown.includes(i) && solution[i].flipped).map((i) => PIECES[i].name)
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
    note = shown.length
      ? `${shown.length} of ${ALL.length} pieces shown.${toFlip.length ? ` Smooth side up: ${toFlip.join(', ')}.` : ''}`
      : 'Nothing shown yet. Take a hint when you need one.';
  }

  const label = `Board with ${open.map((i) => LABELS[i]).join(', ')} left open. ` +
    (shown.length ? `Pieces shown: ${ALL.filter((i) => shown.includes(i)).map((i) => PIECES[i].name).join(', ')}.` : 'No pieces shown.');

  return (
    <>
      <div className="min-w-0">
        <Board label={label} open={open}>
          {solution && ALL.filter((i) => shown.includes(i)).map((i) => (
            // A new key for each solution, so that the pieces fade in again.
            <PieceShape key={`${index} ${i}`} piece={PIECES[i]} squares={solution[i].squares.map((s) => SQUARES[s])} className="piece-in" />
          ))}
        </Board>
      </div>

      <div className="grid min-w-0 content-start gap-5">
        {sidePicker}

        <div aria-live="polite">
          <p className="font-medium">{status}</p>
          <p className="min-h-6 text-soft">{note}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-main" disabled={!solution || allShown} onClick={hint}>Show one piece</button>
          <button type="button" className="btn" disabled={!solution || allShown} onClick={() => setShown(ALL)}>Show all</button>
          <button type="button" className="btn" disabled={!shown.length} onClick={() => setShown([])}>Start over</button>
        </div>

        <section>
          <h2 className="mb-2 text-lg font-bold">Or tap the piece you’re stuck on</h2>
          <PieceTray
            shapes={PIECES.map(({ squares }) => (side === 'smooth' ? mirror(squares) : squares))}
            used={(i) => shown.includes(i)}
            buttonProps={(i) => ({ 'aria-pressed': shown.includes(i), disabled: !solution, onClick: () => toggle(i) })}
          />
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
    </>
  );
}
