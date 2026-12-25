import type { Side } from '../solver/puzzle';

const OPTIONS: { side: Side; label: string }[] = [
  { side: 'rough', label: 'Rough side' },
  { side: 'either', label: 'Either side' },
  { side: 'smooth', label: 'Smooth side' },
];

interface SidePickerProps {
  side: Side;
  onChange: (side: Side) => void;
}

export default function SidePicker({ side, onChange }: SidePickerProps) {
  return (
    <div role="group" aria-labelledby="side-title" className="grid grid-cols-3 rounded-xl bg-fill p-1">
      {OPTIONS.map((option) => (
        <button
          key={option.side}
          type="button"
          aria-pressed={side === option.side}
          className={`min-h-11 rounded-lg px-1 ${side === option.side ? 'bg-ink font-medium text-page' : ''}`}
          onClick={() => onChange(option.side)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
