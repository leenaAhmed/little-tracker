import { useState, type CSSProperties } from 'react'

/** Where each piece flies to when the day is complete, in rem from the biggest dot. */
const BURST = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * 2 * Math.PI
  const far = i % 2 ? 3.25 : 4.5
  return { x: Math.cos(angle) * far, y: Math.sin(angle) * far }
})

/** How far along the day is, as dots that grow, and hop when a step is done. Give it a key per day. */
export function DailySteps({ done, total }: { done: number; total: number }) {
  const [last, setLast] = useState(done)
  const [hops, setHops] = useState(0)
  if (done !== last) {
    setLast(done)
    // Only a step forward is worth a hop.
    if (done > last) setHops(hops + 1)
  }
  const all = done === total
  // On opening and on finishing, a wave from the smallest up. Otherwise the new dot leads and the others follow.
  const wave = all || hops === 0
  // Everyone holds still for a moment before the last wave.
  const hush = all && hops > 0 ? 0.45 : 0

  return (
    <section className={`steps${all ? ' all' : ''}`} aria-live="polite">
      {/* A new key plays the hop again. */}
      <div key={hops} className="dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => {
          const newest = hops > 0 && i === done - 1
          const wait = wave ? i / total : (done - 1 - i) / total
          const style = { '--i': i / Math.max(1, total - 1), '--wait': `${hush + wait * 0.35}s`, '--up': newest || all ? '-1.125rem' : '-0.4rem' }
          const look = i < done ? (newest ? 'on new' : 'on') : i === done ? (done === total - 1 ? 'next last' : 'next') : ''
          return <i key={i} className={look} style={style as CSSProperties} />
        })}
        {all && hops > 0 && (
          <span className="burst">
            {BURST.map(({ x, y }, i) => <b key={i} style={{ '--x': `${x}rem`, '--y': `${y}rem` } as CSSProperties} />)}
          </span>
        )}
      </div>
      <p>
        <b>{all ? 'All your daily steps are done' : `${done} of ${total} daily steps`}</b>
        <small>{all ? 'Rest easy, you earned it' : `${total - done} to go`}</small>
      </p>
    </section>
  )
}
