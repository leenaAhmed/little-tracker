import { useState } from 'react'
import { Segments } from '../../components/Segments'
import { Switch } from '../../components/Switch'
import { setSound, soundOn, chime } from '../../data/sound'
import { setTheme, theme, type Theme } from '../../data/theme'

const THEMES: { id: Theme; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'auto', label: 'Auto' },
]

export function Appearance() {
  const [current, setCurrent] = useState(theme)
  const [sound, setSoundShown] = useState(soundOn)
  return (
    <section className="panel stack">
      <h2>Appearance</h2>
      <Segments label="Appearance" options={THEMES} value={current} onChange={(id) => { setTheme(id); setCurrent(id) }} />
      {current === 'auto' && <p className="hint">Follows your phone.</p>}
      <Switch label="Sound when done" checked={sound} onChange={(on) => { setSound(on); setSoundShown(on); if (on) chime() }} />
    </section>
  )
}
