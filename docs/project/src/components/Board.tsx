import { LABELS, PIECES, SQUARES, openSquares } from '../solver/puzzle';
import type { Solution } from '../solver/solver';
import PieceShape from './PieceShape';

interface BoardProps {
  date: Date;
  solution?: Solution;
  /** Indexes of the pieces to draw. */
  shown: ReadonlySet<number>;
}

export default function Board({ date, solution, shown }: BoardProps) {
  const open = openSquares(date);
  const pieces = solution ? PIECES.flatMap((piece, i) => (shown.has(i) ? [{ piece, ...solution[i] }] : [])) : [];
  const label = `Board with ${open.map((i) => LABELS[i]).join(', ')} left open. ` +
    (pieces.length ? `Pieces shown: ${pieces.map(({ piece }) => piece.name).join(', ')}.` : 'No pieces shown.');

  return (
    <svg viewBox="-3 -3 76 86" role="img" aria-label={label} className="mx-auto block w-full max-w-[560px]">
      <path
        d="M-1.5 -1.5H61.5V18.5H71.5V81.5H38.5V71.5H-1.5Z"
        fill="#c98f55" stroke="#8a5a2e" strokeWidth={2.4} strokeLinejoin="round"
      />
      {SQUARES.map(([x, y], i) => {
        const isOpen = open.includes(i);
        return (
          <g key={LABELS[i]}>
            <rect
              x={x * 10 + 0.35} y={y * 10 + 0.35} width={9.3} height={9.3} rx={1}
              fill={isOpen ? '#fff' : '#e9c391'} stroke={isOpen ? '#d63031' : 'none'} strokeWidth={0.8}
            />
            <text
              x={x * 10 + 5} y={y * 10 + 5.3} fill="#4a2f1a"
              fontSize={isOpen ? 4 : 3.4} fontWeight={isOpen ? 700 : 400}
            >
              {LABELS[i]}
            </text>
          </g>
        );
      })}
      {pieces.map(({ piece, squares }) => (
        <PieceShape key={piece.name} piece={piece} squares={squares.map((i) => SQUARES[i])} className="piece-in" />
      ))}
    </svg>
  );
}
