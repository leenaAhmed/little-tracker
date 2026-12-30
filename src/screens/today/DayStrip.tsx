import type { CSSProperties } from 'react'
import { addDays, format } from '../../domain/dates'
import { dayRatio, spanAt } from '../../domain/progress'
import type { AppData, Day } from '../../domain/types'

/** The last seven days, each with a bar for its daily habits. */
export function DayStrip({ data, today, day, openDay }: { data: AppData; today: Day; day: Day; openDay: (d: Day) => void }) {
  const { habits, logs } = data
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  return (
    <div className="strip" role="group" aria-label="Last seven days">
      {days.map((d) => (
        <button
          key={d}
          aria-pressed={d === day}
          aria-label={format(d, { weekday: 'long', day: 'numeric', month: 'long' })}
          disabled={!habits.some((h) => spanAt(h, d))}
          onClick={() => openDay(d)}
        >
          <span>{format(d, { weekday: 'short' })}</span>
          <b>{Number(d.slice(8))}</b>
          <i style={{ '--r': dayRatio(habits, logs, d) ?? 0 } as CSSProperties} />
        </button>
      ))}
    </div>
  )
}
