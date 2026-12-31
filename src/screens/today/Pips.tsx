import { useState, type CSSProperties } from 'react'

/** More than this may not fit on one line, so they have no middle to meet in. */
const ONE_LINE = 10

/** A dot for each time toward a weekly or monthly goal. Reaching the goal gathers them into one for a moment. Give it a key per day. */
export function Pips({ count, target }: { count: number; target: number }) {
  const met = count >= target
  // Only a goal reached while looking, not one that was already met.
  const [waiting, setWaiting] = useState(!met)
  if (!met && !waiting) setWaiting(true)

  const total = Math.max(target, count)
  return (
    <span className={`pips${met && waiting ? ' met' : ''}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < count ? 'on' : ''} style={{ '--to-middle': total > ONE_LINE ? 0 : (total - 1) / 2 - i } as CSSProperties} />
      ))}
    </span>
  )
}
