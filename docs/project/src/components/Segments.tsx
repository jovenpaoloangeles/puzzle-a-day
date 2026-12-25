interface SegmentsProps<T extends string> {
  /** The id of the element that names this group, or the name itself. */
  labelledBy?: string;
  label?: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of buttons of which one is on. */
export default function Segments<T extends string>({ labelledBy, label, options, value, onChange }: SegmentsProps<T>) {
  return (
    <div role="group" aria-labelledby={labelledBy} aria-label={label} className="grid grid-cols-3 rounded-xl bg-fill p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          className={`min-h-11 rounded-lg px-1 ${value === option.value ? 'bg-ink font-medium text-page' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
