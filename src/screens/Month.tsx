import { useState } from 'react'
import { ShareSheet } from './share/ShareSheet'
import { HabitIcon } from '../components/HabitIcon'
import { Icon } from '../components/Icon'
import { percent, times } from '../components/format'
import { useLittle } from '../data/store'
import { addDays, addMonths, daysBetween, format, monthEnd, monthStart, weekStart } from '../domain/dates'
import { countDone, dayRatio, monthScore, overallRatio, ratio } from '../domain/progress'
import { CATEGORIES, categoryOf } from '../domain/categories'
import type { Day } from '../domain/types'

export function Month({ today, openDay }: { today: Day; openDay: (d: Day) => void }) {
  const { habits, logs } = useLittle().data
  const [month, setMonth] = useState(monthStart(today))
  const [sharing, setSharing] = useState(false)
  const last = monthEnd(month)
  const days = Array.from({ length: daysBetween(month, last) + 1 }, (_, i) => addDays(month, i))
  const blanks = daysBetween(weekStart(month), month)
  const earliest = habits.flatMap((h) => h.spans.map((s) => s.from)).sort()[0] ?? today
  const shown = habits.filter((h) => h.spans.some((s) => s.from <= last && (!s.to || s.to >= month)))
  const overall = overallRatio(shown, logs, month, today)

  return (
    <>
      <header className="top month-nav">
        <button className="round" aria-label="Previous month" disabled={month <= monthStart(earliest)} onClick={() => setMonth(addMonths(month, -1))}>
          <Icon name="left" />
        </button>
        <h1>{format(month, { month: 'long', year: month.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric' })}</h1>
        <button className="round" aria-label="Next month" disabled={month >= monthStart(today)} onClick={() => setMonth(addMonths(month, 1))}>
          <Icon name="right" />
        </button>
      </header>

      <section className="hero">
        <strong>{percent(overall)}</strong>
        <p>{!habits.length ? 'Add a habit and your month fills in here' : overall === null ? 'Your score shows up once you finish a goal' : last >= today ? 'of your goals met so far' : 'of your goals met'}</p>
      </section>

      {days.some((d) => logs[d]?.length) && <button className="soft" onClick={() => setSharing(true)}>Share this month</button>}
      {sharing && <ShareSheet month={month} today={today} close={() => setSharing(false)} />}

      <section className="panel">
        <h2>Daily habits, day by day</h2>
        <div className="calendar">
          {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => <span key={d}>{d}</span>)}
          {days.map((d, i) => {
            const r = d > today ? null : dayRatio(habits, logs, d)
            const level = r === null ? 'none' : Math.ceil(r * 4)
            return (
              <button
                key={d}
                className={`l-${level}${d === today ? ' now' : ''}`}
                style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
                disabled={d > today || !habits.some((h) => h.spans.some((s) => s.from <= d && (!s.to || s.to >= d)))}
                aria-label={`${format(d, { day: 'numeric', month: 'long' })}${r === null ? '' : `, ${percent(r)} done`}`}
                onClick={() => openDay(d)}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        <p className="scale"><span>None</span><i className="l-0" /><i className="l-1" /><i className="l-2" /><i className="l-3" /><i className="l-4" /><span>All</span></p>
        <p className="hint">Tap a day to see it or fix it.</p>
      </section>

      {CATEGORIES.map((c) => {
        const list = shown.filter((h) => categoryOf(h) === c.id)
        if (!list.length) return null
        return (
          <section key={c.id} className={`panel g-${c.id}`}>
            <h2>{c.name}</h2>
            <ul className="bars">
              {list.map((h) => {
                const r = ratio(monthScore(h, logs, month, today))
                return (
                  <li key={h.id}>
                    <HabitIcon habit={h} />
                    <span className="name" dir="auto">{h.name}</span>
                    <b>{percent(r)}</b>
                    <span className="bar"><i style={{ width: `${(r ?? 0) * 100}%` }} /></span>
                    <small>{times(countDone(logs, h.id, month, last))}{r === null && last >= today ? ' · still in progress' : ''}</small>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
