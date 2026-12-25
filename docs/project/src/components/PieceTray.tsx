import type { ButtonHTMLAttributes } from 'react';
import { PIECES, type Point } from '../solver/puzzle';
import PieceShape from './PieceShape';

interface PieceTrayProps {
  /** Each piece the way it should be drawn. */
  shapes: readonly (readonly Point[])[];
  /** Pieces that are already on the board. */
  used: (piece: number) => boolean;
  buttonProps: (piece: number) => ButtonHTMLAttributes<HTMLButtonElement>;
}

export default function PieceTray({ shapes, used, buttonProps }: PieceTrayProps) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {PIECES.map((piece, i) => {
        const squares = shapes[i];
        const width = Math.max(...squares.map(([x]) => x)) + 1;
        const height = Math.max(...squares.map(([, y]) => y)) + 1;
        const { className = '', ...props } = buttonProps(i);
        return (
          <button
            key={piece.name}
            type="button"
            aria-label={`Piece ${piece.name}`}
            {...props}
            className={`btn h-20 !p-2 ${used(i) ? 'border-dashed !bg-fill' : ''} ${className}`}
          >
            {/* The same scale for every piece, with the piece in the middle. */}
            <svg viewBox={`${width * 5 - 20.5} ${height * 5 - 20.5} 41 41`} className={`h-full w-full ${used(i) ? 'opacity-30' : ''}`} aria-hidden>
              <PieceShape piece={piece} squares={squares} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
