import type { Side } from './puzzle';
import { blockers, solve, type Placed, type Result } from './solver';

export interface SolveRequest {
  open: number[];
  side: Side;
  fixed: Placed;
}

export interface SolveReply extends Result {
  /** If there is no solution: the pieces of which taking off any one would make it solvable. */
  blockers: number[];
}

export const reply = ({ open, side, fixed }: SolveRequest): SolveReply => {
  const result = solve(open, side, fixed);
  return { ...result, blockers: result.total ? [] : blockers(open, side, fixed) };
};

self.onmessage = ({ data }: MessageEvent<SolveRequest>) => {
  self.postMessage(reply(data));
};
