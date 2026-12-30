import { ChevronDown } from 'lucide-react'
import { useRef, useState } from 'react'
import type { CategoryId } from '../../domain/types'
import { Glyph, ICONS } from '../../components/HabitIcon'

/** The current icon as a button; tapping it opens the full set as a dropdown. */
export function IconPicker({ value, category, onChange }: { value: string; category: CategoryId; onChange: (name: string) => void }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  const close = () => {
    setOpen(false)
    button.current?.focus()
  }

  return (
    // Only listens for Escape on its way up from the buttons inside.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={`icon-picker g-${category}`}
      onKeyDown={(e) => {
        // Closes the dropdown only, not the sheet around it.
        if (open && e.key === 'Escape') {
          e.preventDefault()
          close()
        }
      }}
    >
      <span className="label" aria-hidden="true">Icon</span>
      <button ref={button} type="button" className="icon-button" aria-label={`Icon: ${value}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Glyph name={value} />
        <ChevronDown className="chevron" aria-hidden="true" />
      </button>
      {open && (
        <>
          <button type="button" className="catcher" tabIndex={-1} aria-label="Close icons" onClick={close} />
          <div className="icons" role="group" aria-label="Choose an icon">
            {Object.keys(ICONS).map((name) => (
              <button key={name} type="button" aria-label={name} aria-pressed={value === name} onClick={() => { onChange(name); close() }}>
                <Glyph name={name} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
