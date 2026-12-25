import type { Piece, Point } from '../solver/puzzle';

interface PieceShapeProps {
  piece: Piece;
  squares: readonly Point[];
  className?: string;
  selected?: boolean;
}

/** A piece in SVG, 10 units a square, with its outline and letter so that colour is not the only cue. */
export default function PieceShape({ piece, squares, className, selected }: PieceShapeProps) {
  const has = (x: number, y: number) => squares.some(([a, b]) => a === x && b === y);
  const fill = squares.map(([x, y]) => `M${x * 10} ${y * 10}h10v10h-10z`).join('');
  const outline = squares
    .map(([x, y]) => [
      has(x, y - 1) ? '' : `M${x * 10} ${y * 10}h10`,
      has(x, y + 1) ? '' : `M${x * 10} ${y * 10 + 10}h10`,
      has(x - 1, y) ? '' : `M${x * 10} ${y * 10}v10`,
      has(x + 1, y) ? '' : `M${x * 10 + 10} ${y * 10}v10`,
    ].join(''))
    .join('');
  const [letterX, letterY] = squares[squares.length >> 1];

  return (
    <g className={className} data-piece={piece.name}>
      <path d={fill} fill={piece.color} stroke={piece.color} strokeWidth={0.2} />
      <path d={outline} fill="none" stroke="#2b1d14" strokeWidth={0.9} strokeLinecap="round" />
      {selected && <path d={outline} fill="none" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" strokeDasharray="1.6 1.8" />}
      <text x={letterX * 10 + 5} y={letterY * 10 + 5.3} fontSize={4.8} fontWeight={700} fill={piece.ink}>
        {piece.name}
      </text>
    </g>
  );
}
