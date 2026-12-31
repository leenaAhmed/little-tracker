interface Props<T extends string> {
  options: { id: T; label: string }[]
  /** Null until something is chosen. */
  value: T | null
  /** Left out inside a fieldset, whose legend already names it. */
  label?: string
  onChange: (id: T) => void
}

/** Two or three choices side by side, one of them on. */
export const Segments = <T extends string>({ options, value, label, onChange }: Props<T>) => (
  <div className={options.length === 2 ? 'segments two' : 'segments'} role={label ? 'group' : undefined} aria-label={label}>
    {options.map(({ id, label }) => (
      <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>
    ))}
  </div>
)
