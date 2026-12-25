import type { Side } from '../solver/puzzle';
import Segments from './Segments';

const OPTIONS = [
  { value: 'rough', label: 'Rough side' },
  { value: 'either', label: 'Either side' },
  { value: 'smooth', label: 'Smooth side' },
] as const;

interface SidePickerProps {
  side: Side;
  onChange: (side: Side) => void;
}

export default function SidePicker({ side, onChange }: SidePickerProps) {
  return (
    <section>
      <h2 id="side-title" className="mb-2 text-lg font-bold">Which way up are your pieces?</h2>
      <Segments labelledBy="side-title" options={OPTIONS} value={side} onChange={onChange} />
    </section>
  );
}
