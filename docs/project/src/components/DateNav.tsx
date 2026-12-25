import { useEffect, useRef } from 'react';
import { addDays, fromIso, toIso } from '../utils/date';

interface DateNavProps {
  date: Date;
  /** Null means today. */
  onChange: (date: Date | null) => void;
}

export default function DateNav({ date, onChange }: DateNavProps) {
  const input = useRef<HTMLInputElement>(null);
  const iso = toIso(date);

  // Not a controlled input: that would undo a year while it is still being typed.
  useEffect(() => {
    if (input.current && input.current.value !== iso) input.current.value = iso;
  }, [iso]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn" aria-label="Previous day" onClick={() => onChange(addDays(date, -1))}>‹</button>
      <input
        ref={input}
        type="date"
        className="btn"
        aria-label="Date"
        defaultValue={iso}
        onChange={(e) => {
          const next = fromIso(e.target.value);
          if (next) onChange(next);
        }}
      />
      <button type="button" className="btn" aria-label="Next day" onClick={() => onChange(addDays(date, 1))}>›</button>
      <button type="button" className="btn" onClick={() => onChange(null)}>Today</button>
    </div>
  );
}
