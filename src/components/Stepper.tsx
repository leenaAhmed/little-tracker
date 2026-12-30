import { Icon } from './Icon'

interface Props {
  label: string
  value: number
  min: number
  max: number
  step: number
  /** Shown in place of zero. */
  empty?: string
  onChange: (n: number) => void
}

export function Stepper({ label, value, min, max, step, empty, onChange }: Props) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" className="round" aria-label="Less" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}><Icon name="minus" /></button>
      <output>{value === 0 && empty ? empty : value}</output>
      <button type="button" className="round" aria-label="More" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}><Icon name="plus" /></button>
    </div>
  )
}
