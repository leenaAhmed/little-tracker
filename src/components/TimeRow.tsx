interface Props {
  label: string
  hint?: string
  /** HH:MM, or null when off. */
  value: string | null
  /** The time it starts at when switched on. */
  fallback: string
  onChange: (v: string | null) => void
}

export function TimeRow({ label, hint, value, fallback, onChange }: Props) {
  return (
    <div className="time-row">
      <label className="switch">
        <input type="checkbox" role="switch" checked={!!value} onChange={(e) => onChange(e.target.checked ? fallback : null)} />
        <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      </label>
      {value && <input type="time" aria-label={`${label} time`} value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />}
    </div>
  )
}
