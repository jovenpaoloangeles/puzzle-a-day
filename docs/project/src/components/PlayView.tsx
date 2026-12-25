import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useSolutions } from '../hooks/useSolutions';
import {
  isSolved, isStarted, newGame, place, placeOn, placeOver, placedSquares, reorient, shapeOf, squaresUnder, takeOff, fits,
  type Game, type Pose,
} from '../play/game';
import { formatTime, streak, type Solves } from '../play/record';
import { useDrag, type Drag } from '../play/useDrag';
import { HINT_ORDER, LABELS, PIECES, SQUARES, openSquares, type Point, type Side } from '../solver/puzzle';
import { toIso } from '../utils/date';
import Board from './Board';
import PieceShape from './PieceShape';
import PieceTray from './PieceTray';

const START = 'Drag a piece onto the board. Or tap it, then tap a square.';
const ARROWS: Record<string, Point> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const round = ([x, y]: Point): Point => [Math.round(x), Math.round(y)];
const orList = (names: string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : names[0];

interface PlayViewProps {
  date: Date;
  side: Side;
  sidePicker: ReactNode;
  game: Game;
  onChange: (update: (game: Game) => Game) => void;
  onSolved: (game: Game) => void;
  solves: Solves;
}

/** The board to play on, or to copy a real board to. Give it a key for each puzzle. */
export default function PlayView({ date, side, sidePicker, game, onChange, onSolved, solves }: PlayViewProps) {
  const open = openSquares(date);
  const { poses } = game;
  const placed = placedSquares(poses);
  const solved = isSolved(game);
  const running = isStarted(game) && !solved;

  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState(isStarted(game) ? '' : START);
  // The board that the player asked about. The answer goes away when the board changes.
  const [asked, setAsked] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const [cursorVisible, setCursorVisible] = useState(false);
  const board = useRef<SVGSVGElement>(null);

  const checking = asked === JSON.stringify(placed);
  const { result, failed } = useSolutions(checking && !solved ? { open, side, fixed: placed } : null);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      if (!document.hidden) onChange((g) => ({ ...g, seconds: g.seconds + 1 }));
    }, 1000);
    return () => clearInterval(timer);
  }, [running, onChange]);

  // Not every browser follows touch-action inside an SVG, so this also keeps the page still while a piece is dragged.
  useEffect(() => {
    const svg = board.current;
    const hold = (event: TouchEvent) => {
      if (event.cancelable && (event.target as Element).closest('.grab')) event.preventDefault();
    };
    svg?.addEventListener('touchmove', hold, { passive: false });
    return () => svg?.removeEventListener('touchmove', hold);
  }, []);

  const commit = (next: Pose[], helped = game.helped) => {
    const after = { ...game, poses: next, helped };
    onChange((g) => ({ ...g, poses: next, helped }));
    setMessage('');
    if (isSolved(after)) {
      setSelected(null);
      onSolved(after);
    }
  };

  const drop = ({ piece, corner }: Drag) => {
    setSelected(piece);
    const next = place(poses, open, piece, round(corner));
    if (next) {
      commit(next);
      return;
    }
    const touchesBoard = shapeOf(piece, poses[piece]).some((square) => squaresUnder([square], round(corner)));
    if (poses[piece].at && !touchesBoard) commit(takeOff(poses, piece));
    else if (touchesBoard) setMessage(`Piece ${PIECES[piece].name} doesn’t fit there.`);
  };
  const { drag, start } = useDrag(board, drop);

  const change = (how: 'turn' | 'flip') => {
    if (selected === null || solved || (how === 'flip' && side !== 'either')) return;
    const next = reorient(poses, open, selected, how);
    commit(next);
    if (poses[selected].at && !next[selected].at) setMessage(`Piece ${PIECES[selected].name} doesn’t fit there that way, so it came off.`);
  };

  const remove = () => {
    if (selected !== null && poses[selected].at && !solved) commit(takeOff(poses, selected));
  };

  const pieceOn = (square: number) => placed.findIndex((squares) => squares?.includes(square));

  const tapSquare = (square: number) => {
    if (solved) return;
    const covering = pieceOn(square);
    if (covering >= 0) {
      setSelected(covering);
      return;
    }
    if (selected === null) {
      setMessage('Choose a piece first.');
      return;
    }
    const next = placeOver(poses, open, selected, square);
    if (next) commit(next);
    else setMessage(open.includes(square)
      ? `${LABELS[square]} has to stay open.`
      : `Piece ${PIECES[selected].name} doesn’t fit there. Turn it, or try another square.`);
  };

  const ask = () => {
    setAsked(JSON.stringify(placed));
    setMessage('');
    onChange((g) => ({ ...g, helped: true }));
  };

  const placeNext = () => {
    const solution = result?.solutions[0];
    const piece = HINT_ORDER.find((i) => !poses[i].at);
    if (!solution || piece === undefined) return;
    const next = placeOn(poses, piece, solution[piece].squares, solution[piece].flipped);
    commit(next, true);
    setAsked(JSON.stringify(placedSquares(next)));
    if (!next.every((pose) => pose.at)) setSelected(piece);
  };

  const startOver = () => {
    onChange(() => newGame(side));
    setSelected(null);
    setAsked(null);
    setMessage(START);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'r') change('turn');
    else if (key === 'f') change('flip');
    else if (key === 'delete' || key === 'backspace') remove();
    else return;
    event.preventDefault();
  };

  const onSquareKey = (event: KeyboardEvent, square: number) => {
    const arrow = ARROWS[event.key];
    if (event.key === 'Enter' || event.key === ' ') tapSquare(square);
    else if (arrow) {
      const [x, y] = SQUARES[square];
      const next = SQUARES.findIndex(([a, b]) => a === x + arrow[0] && b === y + arrow[1]);
      if (next >= 0) {
        setCursor(next);
        board.current?.querySelector<SVGGElement>(`[data-square="${next}"]`)?.focus();
      }
    } else return;
    event.preventDefault();
  };

  let status = message;
  if (solved) {
    status = game.helped
      ? 'Solved, with help. That doesn’t count for your streak.'
      : `Solved in ${formatTime(game.seconds)}!`;
  } else if (checking && !message) {
    if (failed) status = 'The solver could not start. Reload the page to try again.';
    else if (!result) status = 'Checking…';
    else if (result.total) {
      status = `Yes. There ${result.total === 1 ? 'is 1 way' : `are ${result.total.toLocaleString('en')} ways`} to finish from here.`;
    } else if (!isStarted(game)) status = 'No. This day can’t be solved this way up.';
    else if (result.blockers.length) {
      status = `Not from here. Take off ${orList(result.blockers.map((i) => PIECES[i].name))} and you can.`;
    } else status = 'Not from here. More than one piece has to move.';
  }

  const best = solves[toIso(date)]?.seconds;
  const days = streak(solves);
  const stats = [
    ['Time', formatTime(game.seconds)],
    ['Best this day', best == null ? '–' : formatTime(best)],
    ['Streak', `${days} ${days === 1 ? 'day' : 'days'}`],
  ];

  const target = drag && { ...poses[drag.piece], at: round(drag.corner) };
  const landing = drag && target && fits(poses, open, drag.piece, target) ? squaresUnder(shapeOf(drag.piece, target), target.at) : null;
  const [cursorX, cursorY] = SQUARES[cursor];

  return (
    <>
      <div className="min-w-0" onKeyDown={onKeyDown}>
        <Board
          svgRef={board}
          open={open}
          label={`Board with ${open.map((i) => LABELS[i]).join(', ')} to leave open. Move with the arrow keys.`}
          squareProps={(i) => {
            const covering = pieceOn(i);
            const state = covering >= 0 ? `piece ${PIECES[covering].name}` : open.includes(i) ? 'leave open' : 'empty';
            return {
              role: 'button',
              tabIndex: i === cursor ? 0 : -1,
              'aria-label': `${LABELS[i]}, ${state}`,
              className: 'cursor-pointer outline-none',
              onClick: () => tapSquare(i),
              onKeyDown: (e) => onSquareKey(e, i),
              onFocus: (e) => {
                setCursor(i);
                setCursorVisible(e.currentTarget.matches(':focus-visible'));
              },
              onBlur: () => setCursorVisible(false),
              ...{ 'data-square': i },
            };
          }}
        >
          {landing?.map((i) => (
            <rect key={i} x={SQUARES[i][0] * 10} y={SQUARES[i][1] * 10} width={10} height={10} fill="#2b1d14" opacity={0.35} pointerEvents="none" />
          ))}
          {placed.map((squares, i) => squares && (
            <g
              key={PIECES[i].name}
              // It stays in the page while it is dragged, because the touch belongs to this element.
              opacity={drag?.piece === i ? 0.25 : 1}
              className={solved ? '' : 'grab'}
              onPointerDown={(e) => {
                const { at } = poses[i];
                if (at && !solved) start(e, i, ([x, y]) => [x - at[0], y - at[1]]);
              }}
              onClick={() => !solved && setSelected(i)}
            >
              <PieceShape piece={PIECES[i]} squares={squares.map((s) => SQUARES[s])} selected={selected === i} />
            </g>
          ))}
          {cursorVisible && (
            <rect x={cursorX * 10 + 0.6} y={cursorY * 10 + 0.6} width={8.8} height={8.8} rx={1} fill="none" stroke="#2f7de1" strokeWidth={1.2} pointerEvents="none" />
          )}
          {drag && (
            <g transform={`translate(${drag.corner[0] * 10} ${drag.corner[1] * 10})`} opacity={0.9} pointerEvents="none">
              <PieceShape piece={PIECES[drag.piece]} squares={shapeOf(drag.piece, poses[drag.piece])} />
            </g>
          )}
        </Board>
      </div>

      <div className="grid min-w-0 content-start gap-5" onKeyDown={onKeyDown}>
        <PieceTray
          shapes={poses.map((pose, i) => shapeOf(i, pose))}
          used={(i) => poses[i].at !== null}
          buttonProps={(i) => ({
            'aria-pressed': selected === i,
            'aria-label': `Piece ${PIECES[i].name}${poses[i].at ? ', on the board' : ''}`,
            className: `touch-none ${selected === i ? 'ring-2 ring-ink' : ''}`,
            disabled: solved,
            onPointerDown: (e) => {
              const shape = shapeOf(i, poses[i]);
              const middle: Point = [(Math.max(...shape.map(([x]) => x)) + 1) / 2, (Math.max(...shape.map(([, y]) => y)) + 1) / 2];
              start(e, i, () => middle);
            },
            onClick: () => setSelected(selected === i ? null : i),
          })}
        />

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" aria-keyshortcuts="r" disabled={selected === null || solved} onClick={() => change('turn')}>Turn</button>
          <button type="button" className="btn" aria-keyshortcuts="f" disabled={selected === null || solved || side !== 'either'} onClick={() => change('flip')}>Flip over</button>
          <button type="button" className="btn" aria-keyshortcuts="Delete" disabled={selected === null || !poses[selected].at || solved} onClick={remove}>Take off</button>
          <button type="button" className="btn" disabled={!isStarted(game)} onClick={startOver}>Start over</button>
        </div>

        <p aria-live="polite" className="min-h-12 font-medium">{status}</p>

        {!solved && (
          <div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-main" onClick={ask}>Can I still finish from here?</button>
              {checking && !!result?.total && (
                <button type="button" className="btn" onClick={placeNext}>Place one piece for me</button>
              )}
            </div>
            <p className="mt-2 text-sm text-soft">Asking counts as help. A solve with help doesn’t count for your streak.</p>
          </div>
        )}

        <dl className="grid grid-cols-3 gap-2">
          {stats.map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm text-soft">{name}</dt>
              <dd className="text-xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        {sidePicker}
      </div>
    </>
  );
}
