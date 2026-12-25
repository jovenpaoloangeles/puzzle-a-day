# Puzzle-A-Day Solutions

A helper for the "Puzzle-A-Day" calendar puzzle: cover the board with ten pieces so that only today's month, day and weekday stay open. It runs at https://jovenpaoloangeles.github.io/puzzle-a-day/.

## Features

- **Hints**: show one piece at a time, or tap the piece you are stuck on. The solution stays hidden until you ask.
- **Play**: drag, turn and flip the pieces on screen, with a clock and a daily streak
- **Can I still finish from here?** Copy your real board into Play. It tells how many ways are left or which piece to take off, and can place the next piece.
- **Difficulty calendar**: a whole year, coloured by the number of solutions
- **Three ways to lay the pieces**: rough side up, smooth side up, or either side
- **Every date**: any day from 1900 on, with a link to each one, such as `#2026-12-25`
- **All solutions**: the exact count for the day, and up to 200 solutions to look through
- Works on phones, in light and dark mode

## How it works

The app (`docs/project/`, React + TypeScript + Vite + Tailwind CSS) solves the chosen date in the browser, in a web worker. No solutions are stored.

| File | Purpose |
|------|---------|
| `docs/project/src/solver/puzzle.ts` | The board and the pieces |
| `docs/project/src/solver/solver.ts` | Finds every solution for a date |
| `docs/project/src/solver/counts.json` | The number of solutions for every date, for the calendar |
| `docs/project/src/play/` | The rules of the game, dragging, times and streaks |
| `docs/project/src/components/` | The Hints, Play and Calendar views |

`counts.json` only depends on the board and the pieces. After a change to those, run `npm run count` (about a minute).

Games, times and streaks are kept in the browser's local storage. In Play, the keys are R to turn, F to flip and Delete to take off; the arrow keys move over the board and Enter places a piece.

The Python solver is separate, and the app does not use it. It has its own copy of the board and pieces in `puzzle-a-day.ini`; tests on both sides check the same solution counts.

## Development

You need Node.js 22.

```bash
cd docs/project
npm ci
npm run dev
```

Then open http://localhost:5173/puzzle-a-day/.

Checks:

```bash
npm run lint
npx vitest run
npx playwright test   # first time: npx playwright install
npm run build
```

## Python solver

You need Python 3.9 or newer and [`uv`](https://docs.astral.sh/uv/).

```bash
uv venv
uv pip install -r requirements.txt pytest

# Print every solution for a date
uv run python puzzle-a-day.py --date 2026-12-25 --set set1 --no-reflections

# Write a year of solutions to a JSON file
uv run python generate_consolidated_json_ultra_fast.py --year 2027 --max-display 5 --output puzzles_2027.json

# Tests
uv run python -m pytest tests/
```

## Deployment

`.github/workflows/deploy-app.yml` runs all the tests on each push to `main` that changes the app or the Python solver. If they pass, it builds the app and deploys it to GitHub Pages (the `gh-pages` branch).
