// Writes the number of solutions for every date to stdout. Run it with `npm run count`, only after a change to the pieces or the board.
import { countAll } from '../src/solver/countAll';

const sides = ['rough', 'either', 'smooth'] as const;
console.log(`{\n${sides.map((side) => `"${side}": ${JSON.stringify(countAll(side))}`).join(',\n')}\n}`);
