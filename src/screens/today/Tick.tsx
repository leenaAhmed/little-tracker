import { useRef, type PointerEvent } from 'react'
import { Icon } from '../../components/Icon'
import type { Period } from '../../domain/types'

/** Longer than this is a hold. Phones may not send a click after one, so letting go counts by itself. */
const HOLD = 350

/** Marks a habit done. Holding fills the circle and presses down the day's next dot; letting go releases it. */
export function Tick({ name, period, done, onToggle }: { name: string; period: Period; done: boolean; onToggle: () => void }) {
  const pressed = useRef(0)
  const released = useRef(-Infinity)

  // Written straight to the element: a press moves things through CSS, with nothing to render again.
  const press = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    pressed.current = e.timeStamp
    if (!done) e.currentTarget.dataset.held = period
  }
  const letGo = (e: PointerEvent<HTMLButtonElement>) => {
    delete e.currentTarget.dataset.held
    const started = pressed.current
    pressed.current = 0
    if (e.type !== 'pointerup' || !started || e.timeStamp - started < HOLD) return
    const box = e.currentTarget.getBoundingClientRect()
    // Sliding off the circle is a change of mind.
    const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
    released.current = e.timeStamp
    if (inside) onToggle()
  }

  return (
    <button
      className="tick-area"
      role="checkbox"
      aria-checked={done}
      aria-label={`${name} done`}
      onPointerDown={press}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerLeave={letGo}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // The click that follows a hold is the same press. A keyboard's click has no detail.
        if (e.detail > 0 && e.timeStamp - released.current < 400) return
        onToggle()
      }}
    >
      <span className="tick"><Icon name="check" /></span>
    </button>
  )
}
