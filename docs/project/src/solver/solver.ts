import { PIECES, SQUARES, mirror, type Point, type Side } from './puzzle';

export interface Placement {
  /** Indexes into SQUARES. */
  squares: number[];
  /** Whether the piece lies with its smooth side up. False if both sides look the same. */
  flipped: boolean;
}

/** One placement for each piece, in the order of PIECES. */
export type Solution = Placement[];

export interface Result {
  /** How many solutions there are. */
  total: number;
  /** The first of them, at most MAX_SOLUTIONS. */
  solutions: Solution[];
}

export const MAX_SOLUTIONS = 200;

interface Candidate extends Placement {
  piece: number;
  // The covered squares as bits. There are 50 squares, so two numbers hold 25 each.
  low: number;
  high: number;
}

const HALF = 25;
const indexOf = new Map(SQUARES.map(([x, y], i) => [y * 7 + x, i]));

const bits = (squares: readonly number[]): [low: number, high: number] => {
  let low = 0;
  let high = 0;
  for (const i of squares) {
    if (i < HALF) low |= 1 << i;
    else high |= 1 << (i - HALF);
  }
  return [low, high];
};

/** Moves the shape to the top left and sorts its squares in reading order. */
const normalize = (squares: readonly Point[]): Point[] => {
  const left = Math.min(...squares.map(([x]) => x));
  const top = Math.min(...squares.map(([, y]) => y));
  return squares
    .map(([x, y]): Point => [x - left, y - top])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};

/** The different ways a piece can be turned. */
const orientations = (squares: readonly Point[], side: Side) => {
  const found = new Map<string, { shape: Point[]; flipped: boolean }>();
  const addTurns = (start: readonly Point[], flipped: boolean) => {
    let shape = normalize(start);
    for (let i = 0; i < 4; i++) {
      const key = shape.join(' ');
      if (!found.has(key)) found.set(key, { shape, flipped });
      shape = normalize(shape.map(([x, y]) => [-y, x]));
    }
  };
  if (side !== 'smooth') addTurns(squares, false);
  if (side !== 'rough') addTurns(mirror(squares), true);
  return [...found.values()];
};

/** Every placement on the empty board, listed under the first square that it covers. */
const candidates = (side: Side): Candidate[][] => {
  const bySquare: Candidate[][] = SQUARES.map(() => []);
  PIECES.forEach((piece, index) => {
    for (const { shape, flipped } of orientations(piece.squares, side)) {
      const [firstX] = shape[0];
      SQUARES.forEach(([boardX, boardY], first) => {
        const squares: number[] = [];
        for (const [x, y] of shape) {
          const column = boardX - firstX + x;
          const square = column < 0 || column > 6 ? undefined : indexOf.get((boardY + y) * 7 + column);
          if (square === undefined) return;
          squares.push(square);
        }
        const [low, high] = bits(squares);
        bySquare[first].push({ piece: index, squares, flipped, low, high });
      });
    }
  });
  return bySquare;
};

/** Finds every way to cover the board except the `open` squares, using each piece once. */
export function solve(open: readonly number[], side: Side): Result {
  const bySquare = candidates(side);
  const solutions: Solution[] = [];
  const placed: Candidate[] = [];
  let total = 0;

  const fill = (from: number, low: number, high: number, used: number) => {
    // The first uncovered square must be the first square of some placement.
    let square = from;
    while (square < SQUARES.length && (square < HALF ? (low >> square) & 1 : (high >> (square - HALF)) & 1)) square++;
    if (square === SQUARES.length) {
      total++;
      if (solutions.length < MAX_SOLUTIONS) {
        const solution: Solution = [];
        for (const { piece, squares, flipped } of placed) solution[piece] = { squares, flipped };
        solutions.push(solution);
      }
      return;
    }
    for (const c of bySquare[square]) {
      if (used & (1 << c.piece) || low & c.low || high & c.high) continue;
      placed.push(c);
      fill(square + 1, low | c.low, high | c.high, used | (1 << c.piece));
      placed.pop();
    }
  };

  fill(0, ...bits(open), 0);
  return { total, solutions };
}
