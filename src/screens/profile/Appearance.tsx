import { useState } from 'react'
import { setTheme, theme, type Theme } from '../../data/theme'

const THEMES: { id: Theme; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'auto', label: 'Auto' },
]

export function Appearance() {
  const [current, setCurrent] = useState(theme)
  return (
    <section className="panel stack">
      <h2>Appearance</h2>
      <div className="segments" role="group" aria-label="Appearance">
        {THEMES.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={current === id} onClick={() => { setTheme(id); setCurrent(id) }}>{label}</button>
        ))}
      </div>
      {current === 'auto' && <p className="hint">Follows your phone.</p>}
    </section>
  )
}
