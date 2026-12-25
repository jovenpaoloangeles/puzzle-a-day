import type { ReactNode, Ref, SVGProps } from 'react';
import { LABELS, SQUARES } from '../solver/puzzle';

interface BoardProps {
  label: string;
  /** Indexes of the squares to leave open. */
  open: readonly number[];
  /** Makes the squares into controls. */
  squareProps?: (square: number) => SVGProps<SVGGElement>;
  svgRef?: Ref<SVGSVGElement>;
  /** Drawn on top, 10 units a square. */
  children?: ReactNode;
}

export default function Board({ label, open, squareProps, svgRef, children }: BoardProps) {
  return (
    <svg
      ref={svgRef}
      viewBox="-3 -3 76 86"
      role={squareProps ? 'group' : 'img'}
      aria-label={label}
      className="relative z-10 mx-auto block w-full max-w-[560px] select-none overflow-visible"
    >
      <path
        d="M-1.5 -1.5H61.5V18.5H71.5V81.5H38.5V71.5H-1.5Z"
        fill="#c98f55" stroke="#8a5a2e" strokeWidth={2.4} strokeLinejoin="round"
      />
      {SQUARES.map(([x, y], i) => {
        const isOpen = open.includes(i);
        return (
          <g key={LABELS[i]} {...squareProps?.(i)}>
            <rect
              x={x * 10 + 0.35} y={y * 10 + 0.35} width={9.3} height={9.3} rx={1}
              fill={isOpen ? '#fff' : '#e9c391'} stroke={isOpen ? '#d63031' : 'none'} strokeWidth={0.8}
            />
            <text
              x={x * 10 + 5} y={y * 10 + 5.3} fill="#4a2f1a"
              fontSize={isOpen ? 4 : 3.4} fontWeight={isOpen ? 700 : 400}
            >
              {LABELS[i]}
            </text>
          </g>
        );
      })}
      {children}
    </svg>
  );
}
