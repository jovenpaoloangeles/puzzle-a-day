import { PIECES, mirror, type Side } from '../solver/puzzle';
import PieceShape from './PieceShape';

interface PieceTrayProps {
  side: Side;
  shown: ReadonlySet<number>;
  disabled: boolean;
  onToggle: (piece: number) => void;
}

export default function PieceTray({ side, shown, disabled, onToggle }: PieceTrayProps) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {PIECES.map((piece, i) => {
        const squares = side === 'smooth' ? mirror(piece.squares) : piece.squares;
        const width = Math.max(...squares.map(([x]) => x)) + 1;
        const height = Math.max(...squares.map(([, y]) => y)) + 1;
        const isShown = shown.has(i);
        return (
          <button
            key={piece.name}
            type="button"
            className={`btn h-20 !p-2 ${isShown ? 'border-dashed !bg-fill' : ''}`}
            aria-pressed={isShown}
            aria-label={`Piece ${piece.name}`}
            disabled={disabled}
            onClick={() => onToggle(i)}
          >
            {/* The same scale for every piece, with the piece in the middle. */}
            <svg viewBox={`${width * 5 - 20.5} ${height * 5 - 20.5} 41 41`} className={`h-full w-full ${isShown ? 'opacity-30' : ''}`} aria-hidden>
              <PieceShape piece={piece} squares={squares} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
