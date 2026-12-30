import type { CSSProperties } from 'react'

/** How far along the day is, as dots that grow. */
export function DailySteps({ done, total }: { done: number; total: number }) {
  const all = done === total
  return (
    <section className={`steps${all ? ' all' : ''}`} aria-live="polite">
      <div className="dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < done ? 'on' : ''} style={{ '--i': i / Math.max(1, total - 1) } as CSSProperties} />
        ))}
      </div>
      <p>
        <b>{all ? 'All your daily steps are done' : `${done} of ${total} daily steps`}</b>
        <small>{all ? 'Rest easy, you earned it' : `${total - done} to go`}</small>
      </p>
    </section>
  )
}
