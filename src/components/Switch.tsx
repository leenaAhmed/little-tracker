interface Props {
  label: string
  hint?: string
  checked: boolean
  onChange: (on: boolean) => void
}

export const Switch = ({ label, hint, checked, onChange }: Props) => (
  <label className="switch">
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
  </label>
)
