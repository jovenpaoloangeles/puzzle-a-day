/** The board and pieces, the same as [guanglu] in puzzle-a-day.ini. */

/** Column and row of a square on the board, or inside a piece. */
export type Point = readonly [x: number, y: number];

/** Which way up the pieces may lie. */
export type Side = 'rough' | 'either' | 'smooth';

export interface Piece {
  name: string;
  color: string;
  /** Text colour that is readable on `color`. */
  ink: string;
  /** The piece with its rough side up. */
  squares: Point[];
}

const DARK = '#2b1d14';
const LIGHT = '#ffffff';

const piece = (name: string, color: string, ink: string, shape: string): Piece => ({
  name,
  color,
  ink,
  squares: shape.split('/').flatMap((row, y) =>
    [...row].flatMap((square, x): Point[] => (square === '#' ? [[x, y]] : []))),
});

export const PIECES: Piece[] = [
  piece('A', '#8e44ad', LIGHT, '##/.#/.#/.#'),
  piece('B', '#2874c7', LIGHT, '#./##/.#/.#'),
  piece('C', '#1e8449', LIGHT, '###/#..'),
  piece('D', '#ef7d1a', DARK, '.##/.#./##.'),
  piece('E', '#f5c518', DARK, '#.#/###'),
  piece('F', '#d63031', LIGHT, '###/#../#..'),
  piece('G', '#8d5a3b', LIGHT, '.#/##/#.'),
  piece('H', '#f8f5ef', DARK, '#../###/#..'),
  piece('I', '#e58ac0', DARK, '#/#/#/#'),
  piece('J', '#19b5b5', DARK, '##/##/.#'),
];

/** Hints start with the long pieces, which are the hardest to fit in late. */
export const HINT_ORDER = [8, 0, 5, 1, 2, 3, 4, 7, 9, 6];

/** Every square of the board in reading order: 12 months, 31 days, then Sunday to Saturday. */
export const SQUARES: Point[] = [];
for (let y = 0; y < 8; y++) {
  for (let x = 0; x < 7; x++) {
    if ((y < 2 && x === 6) || (y === 7 && x < 4)) continue;
    SQUARES.push([x, y]);
  }
}

export const LABELS: string[] = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ...Array.from({ length: 31 }, (_, i) => String(i + 1)),
  'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat',
];

/** The three squares that stay open on a date: its month, day and weekday. */
export const openSquares = (date: Date): number[] =>
  [date.getMonth(), 12 + date.getDate() - 1, 12 + 31 + date.getDay()];

export const mirror = (squares: readonly Point[]): Point[] => {
  const right = Math.max(...squares.map(([x]) => x));
  return squares.map(([x, y]) => [right - x, y]);
};
