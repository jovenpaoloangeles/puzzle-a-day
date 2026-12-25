import { describe, expect, it } from 'vitest';
import { LABELS, PIECES, SQUARES, openSquares } from './puzzle';
import { countAll, countIndex } from './countAll';
import counts from './counts.json';
import { MAX_SOLUTIONS, blockers, solve, type Placed } from './solver';

const on = (year: number, month: number, day: number) => openSquares(new Date(year, month - 1, day));

describe('puzzle', () => {
  it('has a label for every square, and pieces that leave three open', () => {
    expect(SQUARES).toHaveLength(50);
    expect(LABELS).toHaveLength(50);
    expect(PIECES.reduce((sum, p) => sum + p.squares.length, 0)).toBe(47);
  });

  it('leaves the month, day and weekday open', () => {
    expect(on(2026, 12, 25).map((i) => LABELS[i])).toEqual(['Dec', '25', 'Fri']);
    expect(on(2028, 2, 29).map((i) => LABELS[i])).toEqual(['Feb', '29', 'Tue']);
  });
});

describe('solve', () => {
  // The Python solver in pentomino.py finds the same counts.
  it.each([
    ['rough', [2026, 12, 25], 25],
    ['either', [2026, 12, 25], 765],
    ['smooth', [2026, 12, 25], 2],
    ['smooth', [2026, 7, 6], 4],
    ['smooth', [2026, 10, 5], 1],
    ['smooth', [2026, 12, 21], 0],
    ['rough', [2026, 10, 14], 0],
  ] as const)('%s side on %j has %i solutions', (side, [y, m, d], total) => {
    expect(solve(on(y, m, d), side).total).toBe(total);
  });

  it('covers every square but the open ones exactly once', () => {
    const open = on(2026, 12, 25);
    const { solutions } = solve(open, 'either');
    expect(solutions).toHaveLength(MAX_SOLUTIONS);
    for (const solution of solutions) {
      expect(solution).toHaveLength(PIECES.length);
      const covered = [...open, ...solution.flatMap((p) => p.squares)].sort((a, b) => a - b);
      expect(covered).toEqual(SQUARES.map((_, i) => i));
    }
  });

  it('marks a piece as flipped only if its two sides differ', () => {
    const { solutions } = solve(on(2026, 12, 25), 'either');
    const flipped = new Set(solutions.flatMap((s) => s.flatMap((p, i) => (p.flipped ? [PIECES[i].name] : []))));
    expect(flipped.size).toBeGreaterThan(0);
    for (const name of ['E', 'F', 'H', 'I']) expect(flipped).not.toContain(name);
  });
});

describe('solve from a partly filled board', () => {
  const open = on(2026, 12, 25);
  const [solution] = solve(open, 'rough').solutions;
  const placed: Placed = solution.map(({ squares }, i) => (i < 6 ? squares : null));

  it('counts the ways to finish', () => {
    const all = solve(open, 'rough').solutions;
    const matching = all.filter((other) => placed.every((squares, i) => !squares || other[i].squares.join() === squares.join()));
    const result = solve(open, 'rough', placed);
    expect(result.total).toBe(matching.length);
    expect(result.solutions[0][0]).toBeUndefined();
    expect(result.solutions[0][9].squares).toHaveLength(5);
  });

  it('finds the piece that is in the way', () => {
    // The I piece on Jul to Oct cuts off the squares above it.
    const fixed: Placed = PIECES.map((_, i) => (i === 8 ? [6, 7, 8, 9] : i === 2 ? solution[2].squares : null));
    expect(solve(open, 'rough', fixed).total).toBe(0);
    expect(blockers(open, 'rough', fixed)).toEqual([8]);
  });
});

describe('counts.json', () => {
  it('has a count for every date, the same as the solver', () => {
    for (const side of ['rough', 'smooth'] as const) {
      expect(counts[side]).toHaveLength(12 * 31 * 7);
      for (let i = 0; i < 40; i++) {
        const date = new Date(2026, 0, 1 + i * 37);
        const count = counts[side][countIndex(date.getMonth(), date.getDate(), date.getDay())];
        expect(count).toBe(solve(openSquares(date), side).total);
      }
    }
    expect(counts.either[countIndex(11, 25, 5)]).toBe(765);
  });

  it('is what countAll finds', () => {
    expect(countAll('rough')).toEqual(counts.rough);
  }, 60_000);
});
