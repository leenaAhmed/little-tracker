import { Switch } from './Switch'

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
      <Switch label={label} hint={hint} checked={!!value} onChange={(on) => onChange(on ? fallback : null)} />
      {value && <input type="time" aria-label={`${label} time`} value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />}
    </div>
  )
}
