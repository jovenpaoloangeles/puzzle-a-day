import { PIECES, SQUARES, mirror, type Point, type Side } from '../solver/puzzle';
import { normalize, turn } from '../solver/solver';

/** How a piece lies, and where. */
export interface Pose {
  /** Quarter turns clockwise, 0 to 3. */
  turns: number;
  flipped: boolean;
  /** The top left corner of the piece on the board. Null while it is off the board. */
  at: Point | null;
}

export interface Game {
  /** In the order of PIECES. */
  poses: Pose[];
  seconds: number;
  /** Whether the player asked the solver. */
  helped: boolean;
}

export const newGame = (side: Side): Game => ({
  poses: PIECES.map(() => ({ turns: 0, flipped: side === 'smooth', at: null })),
  seconds: 0,
  helped: false,
});

export const isSolved = (game: Game): boolean => game.poses.every((pose) => pose.at);
export const isStarted = (game: Game): boolean => game.poses.some((pose) => pose.at);

export const shapeOf = (piece: number, { turns, flipped }: Pick<Pose, 'turns' | 'flipped'>): Point[] => {
  const { squares } = PIECES[piece];
  let shape = normalize(flipped ? mirror(squares) : squares);
  for (let i = 0; i < turns; i++) shape = turn(shape);
  return shape;
};

const squareAt = new Map(SQUARES.map(([x, y], i) => [`${x} ${y}`, i]));

/** The board squares under a shape at this corner. Null if part of it is off the board. */
export const squaresUnder = (shape: readonly Point[], [left, top]: Point): number[] | null => {
  const squares = shape.map(([x, y]) => squareAt.get(`${left + x} ${top + y}`));
  return squares.every((i) => i !== undefined) ? squares : null;
};

/** The squares of each piece on the board, and null for the others. */
export const placedSquares = (poses: readonly Pose[]): (number[] | null)[] =>
  poses.map((pose, piece) => pose.at && squaresUnder(shapeOf(piece, pose), pose.at));

/** Whether the piece can lie like this: on the board, on no other piece, and on no open square. */
export const fits = (poses: readonly Pose[], open: readonly number[], piece: number, pose: Pose): boolean => {
  const squares = pose.at && squaresUnder(shapeOf(piece, pose), pose.at);
  if (!squares) return false;
  const taken = new Set([...open, ...placedSquares(poses).flatMap((other, i) => (i === piece ? [] : other ?? []))]);
  return squares.every((i) => !taken.has(i));
};

const replace = (poses: readonly Pose[], piece: number, pose: Pose): Pose[] =>
  poses.map((other, i) => (i === piece ? pose : other));

/** Puts the piece at this corner, or returns null if it does not fit. */
export const place = (poses: readonly Pose[], open: readonly number[], piece: number, at: Point): Pose[] | null => {
  const pose = { ...poses[piece], at };
  return fits(poses, open, piece, pose) ? replace(poses, piece, pose) : null;
};

export const takeOff = (poses: readonly Pose[], piece: number): Pose[] =>
  replace(poses, piece, { ...poses[piece], at: null });

/** Puts the piece so that it covers this square, if that is possible in some way. */
export const placeOver = (poses: readonly Pose[], open: readonly number[], piece: number, square: number): Pose[] | null => {
  const [x, y] = SQUARES[square];
  for (const [dx, dy] of shapeOf(piece, poses[piece])) {
    const placed = place(poses, open, piece, [x - dx, y - dy]);
    if (placed) return placed;
  }
  return null;
};

// Up to two squares away, the nearest first.
const NUDGES: Point[] = [-2, -1, 0, 1, 2]
  .flatMap((y) => [-2, -1, 0, 1, 2].map((x): Point => [x, y]))
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

/** Turns or flips a piece. On the board it moves a little if it has to, or comes off if nothing near fits. */
export const reorient = (poses: readonly Pose[], open: readonly number[], piece: number, change: 'turn' | 'flip'): Pose[] => {
  const { turns, flipped, at } = poses[piece];
  const next = change === 'turn' ? { turns: (turns + 1) % 4, flipped } : { turns, flipped: !flipped };
  const lifted = replace(poses, piece, { ...next, at: null });
  if (!at) return lifted;
  for (const [dx, dy] of NUDGES) {
    const placed = place(lifted, open, piece, [at[0] + dx, at[1] + dy]);
    if (placed) return placed;
  }
  return lifted;
};

/** Puts a piece on exactly these squares, as the solver wants it. */
export const placeOn = (poses: readonly Pose[], piece: number, squares: readonly number[], flipped: boolean): Pose[] => {
  const points = squares.map((i) => SQUARES[i]);
  const at: Point = [Math.min(...points.map(([x]) => x)), Math.min(...points.map(([, y]) => y))];
  const wanted = normalize(points).join(' ');
  const turns = [0, 1, 2, 3].find((n) => shapeOf(piece, { turns: n, flipped }).join(' ') === wanted);
  if (turns === undefined) throw new Error(`Piece ${PIECES[piece].name} does not have this shape`);
  return replace(poses, piece, { turns, flipped, at });
};

/** Checks a stored list of games by puzzle, and drops those that cannot be used. */
export const readGames = (stored: unknown): Record<string, Game> => {
  const isPose = (pose: Pose) =>
    [0, 1, 2, 3].includes(pose.turns) && typeof pose.flipped === 'boolean' &&
    (pose.at === null || (Array.isArray(pose.at) && pose.at.length === 2 && pose.at.every(Number.isInteger)));
  const isGame = (game: Game) =>
    Array.isArray(game?.poses) && game.poses.length === PIECES.length && game.poses.every(isPose) &&
    placedSquares(game.poses).every((squares, i) => squares || !game.poses[i].at) &&
    Number.isFinite(game.seconds) && typeof game.helped === 'boolean';
  return Object.fromEntries(Object.entries((stored ?? {}) as Record<string, Game>).filter(([, game]) => isGame(game)));
};
