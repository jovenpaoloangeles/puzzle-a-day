import type { Side } from './puzzle';
import { solve } from './solver';

export interface SolveRequest {
  open: number[];
  side: Side;
}

self.onmessage = ({ data }: MessageEvent<SolveRequest>) => {
  self.postMessage(solve(data.open, data.side));
};
