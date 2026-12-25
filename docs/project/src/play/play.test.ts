import { describe, expect, it } from 'vitest';
import { PIECES, SQUARES, openSquares } from '../solver/puzzle';
import { solve } from '../solver/solver';
import { newGame, isSolved, place, placeOn, placeOver, placedSquares, readGames, reorient, takeOff } from './game';
import { addSolve, formatTime, readSolves, streak, type Solves } from './record';

const open = openSquares(new Date(2026, 11, 25));
const I = 8;

describe('game', () => {
  it('places a piece only where it fits', () => {
    const { poses } = newGame('either');
    const placed = place(poses, open, I, [0, 0])!;
    expect(placedSquares(placed)[I]).toEqual([0, 6, 12, 19]);
    expect(place(poses, open, I, [6, 0])).toBeNull(); // off the board
    expect(place(poses, open, I, [5, 0])).toBeNull(); // over December
    expect(place(placed, open, 0, [0, 0])).toBeNull(); // over the I piece
    expect(place(placed, open, I, [0, 1])).not.toBeNull(); // a piece is not in its own way
    expect(isSolved({ poses: placed, seconds: 0, helped: false })).toBe(false);
  });

  it('covers the tapped square, even at an edge', () => {
    const { poses } = newGame('either');
    const placed = placeOver(poses, open, I, SQUARES.findIndex(([x, y]) => x === 0 && y === 6))!;
    expect(placedSquares(placed)[I]).toContain(SQUARES.findIndex(([x, y]) => x === 0 && y === 6));
    expect(placeOver(poses, open, I, open[0])).toBeNull();
  });

  it('comes back to the same shape after four turns or two flips', () => {
    const { poses } = newGame('either');
    let turned = poses;
    for (let i = 0; i < 4; i++) turned = reorient(turned, open, 0, 'turn');
    expect(turned).toEqual(poses);
    expect(reorient(reorient(poses, open, 0, 'flip'), open, 0, 'flip')).toEqual(poses);
  });

  it('puts every piece where the solver wants it', () => {
    for (const side of ['rough', 'either', 'smooth'] as const) {
      const [solution] = solve(open, side).solutions;
      let { poses } = newGame(side);
      solution.forEach(({ squares, flipped }, i) => {
        poses = placeOn(poses, i, squares, flipped);
      });
      expect(isSolved({ poses, seconds: 0, helped: true })).toBe(true);
      expect(placedSquares(poses).map((s) => [...s!].sort())).toEqual(solution.map(({ squares }) => [...squares].sort()));
      expect(isSolved({ poses: takeOff(poses, 3), seconds: 0, helped: true })).toBe(false);
    }
  });

  it('drops stored games that are damaged', () => {
    const good = newGame('rough');
    const offBoard = { ...good, poses: good.poses.map((p) => ({ ...p, at: [9, 9] })) };
    const stored = JSON.parse(JSON.stringify({ good, offBoard, short: { ...good, poses: [] }, none: null }));
    expect(Object.keys(readGames(stored))).toEqual(['good']);
    expect(readGames(null)).toEqual({});
    expect(good.poses).toHaveLength(PIECES.length);
  });
});

describe('record', () => {
  const today = new Date(2027, 0, 2);
  const solvedOn = (...days: Date[]) => days.reduce<Solves>((all, day) => addSolve(all, day, 60, false, day), {});

  it('counts days in a row, over the end of a year', () => {
    const solves = solvedOn(new Date(2026, 11, 29), new Date(2026, 11, 31), new Date(2027, 0, 1));
    expect(streak(solves, today)).toBe(2); // today is still to come
    expect(streak(addSolve(solves, today, 60, false, today), today)).toBe(3);
    expect(streak(solves, new Date(2027, 0, 3))).toBe(0);
  });

  it('does not count help, or a day solved later', () => {
    expect(streak(addSolve({}, today, 60, true, today), today)).toBe(0);
    expect(streak(addSolve({}, new Date(2027, 0, 1), 60, false, today), today)).toBe(0);
  });

  it('keeps the best time, and is not made worse by a later solve', () => {
    let solves = addSolve({}, today, 60, true, today);
    expect(solves['2027-01-02']).toEqual({ seconds: null, onDay: false });
    solves = addSolve(solves, today, 60, false, today);
    solves = addSolve(solves, today, 90, false, new Date(2027, 5, 1));
    solves = addSolve(solves, today, 5, true, today);
    expect(solves['2027-01-02']).toEqual({ seconds: 60, onDay: true });
  });

  it('writes times, and drops damaged records', () => {
    expect([0, 65, 3725].map(formatTime)).toEqual(['0:00', '1:05', '1:02:05']);
    expect(readSolves({ a: { seconds: 5, onDay: true }, b: 3, c: { seconds: 'x', onDay: true } })).toEqual({ a: { seconds: 5, onDay: true } });
  });
});
