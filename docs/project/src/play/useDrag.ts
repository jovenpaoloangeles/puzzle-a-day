import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import type { Point } from '../solver/puzzle';

export interface Drag {
  piece: number;
  /** The top left corner of the piece, in squares, not rounded. */
  corner: Point;
}

// A smaller movement is a tap.
const TAP = 6;
// A finger hides the piece, so on touch screens the piece floats this many squares above it.
const LIFT = 1.5;

/** Drags pieces over the board. `onDrop` gets the corner where the piece was let go. */
export function useDrag(board: RefObject<SVGSVGElement>, onDrop: (drag: Drag) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<AbortController | null>(null);
  const dropped = useRef(onDrop);
  useEffect(() => {
    dropped.current = onDrop;
  });
  useEffect(() => () => stop.current?.abort(), []);

  /** Call this on pointer down. `grab` tells where in the piece it is held, given the point on the board in squares. */
  const start = useCallback((event: ReactPointerEvent, piece: number, grab: (point: Point) => Point) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const toBoard = ({ clientX, clientY }: { clientX: number; clientY: number }): Point | null => {
      const matrix = board.current?.getScreenCTM?.();
      if (!matrix) return null;
      const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
      return [x / 10, y / 10];
    };
    const from = toBoard(event);
    if (!from) return;
    const [grabX, grabY] = grab(from);
    const { clientX, clientY, pointerId } = event;
    const lift = event.pointerType === 'touch' ? LIFT : 0;
    let current: Drag | null = null;

    stop.current?.abort();
    const listeners = new AbortController();
    stop.current = listeners;
    const { signal } = listeners;

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId) return;
      if (!current && Math.hypot(e.clientX - clientX, e.clientY - clientY) < TAP) return;
      const point = toBoard(e);
      if (!point) return;
      current = { piece, corner: [point[0] - grabX, point[1] - grabY - lift] };
      setDrag(current);
    }, { signal });
    window.addEventListener('pointerup', (e) => {
      if (e.pointerId !== pointerId) return;
      listeners.abort();
      setDrag(null);
      if (!current) return;
      // The browser may still send a click for this pointer. It is not a tap.
      const swallow = (click: MouseEvent) => click.stopPropagation();
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
      dropped.current(current);
    }, { signal });
    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== pointerId) return;
      listeners.abort();
      setDrag(null);
    }, { signal });
  }, [board]);

  return { drag, start };
}
