import { Users } from 'lucide-react'
import { useState } from 'react'
import { HabitIcon } from '../components/HabitIcon'
import { HabitSheet } from '../components/HabitSheet'
import { FirstSteps } from '../components/FirstSteps'
import { Icon } from '../components/Icon'
import { deleteHabit, saveHabit } from '../data/little'
import { addDays, daysBetween, format, periodOf } from '../domain/dates'
import { countDone, dayRatio, isDone, spanAt } from '../domain/progress'
import type { AppData, Day, Habit, Period } from '../domain/types'

interface Props {
  data: AppData
  today: Day
  day: Day
  setDay: (d: Day) => void
  toggle: (id: string, day: Day) => void
  openHabit: (id: string) => void
  loading: boolean
  shared: Set<string>
  signedIn: boolean
  openSettings: () => void
}

const SECTIONS: { period: Period; title: string; pastTitle: string }[] = [
  { period: 'day', title: 'Every day', pastTitle: 'Every day' },
  { period: 'week', title: 'This week', pastTitle: 'That week' },
  { period: 'month', title: 'This month', pastTitle: 'That month' },
]

export function Today({ data, today, day, setDay, toggle, openHabit, loading, shared, signedIn, openSettings }: Props) {
  const { habits, logs } = data
  const [adding, setAdding] = useState(false)
  const strip = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const active = habits.filter((h) => spanAt(h, day))
  const daily = active.filter((h) => spanAt(h, day)!.period === 'day')
  const doneDaily = daily.filter((h) => isDone(logs, h.id, day)).length
  const allDone = daily.length > 0 && doneDaily === daily.length

  if (!habits.length) return <FirstSteps today={today} loading={loading} signedIn={signedIn} openSettings={openSettings} />

  return (
    <>
      <header className="top split">
        <div>
          <h1>{day === today ? 'Today' : format(day, { weekday: 'long' })}</h1>
          <p>{format(day, { weekday: day === today ? 'long' : undefined, day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="actions">
          <button className="round" aria-label="Settings" onClick={openSettings}><Icon name="bell" /></button>
          <button className="round" aria-label="Add habit" onClick={() => setAdding(true)}><Icon name="plus" /></button>
        </div>
      </header>

      <div className="strip" role="group" aria-label="Last seven days">
        {strip.map((d) => {
          const r = dayRatio(habits, logs, d)
          return (
            <button
              key={d}
              aria-pressed={d === day}
              aria-label={format(d, { weekday: 'long', day: 'numeric', month: 'long' })}
              disabled={!habits.some((h) => spanAt(h, d))}
              onClick={() => setDay(d)}
            >
              <span>{format(d, { weekday: 'short' })}</span>
              <b>{Number(d.slice(8))}</b>
              <i style={{ '--r': r ?? 0 } as React.CSSProperties} />
            </button>
          )
        })}
      </div>

      {day < strip[0] && (
        <button className="link" onClick={() => setDay(today)}>
          Back to today
        </button>
      )}

      {daily.length > 0 && (
        <section className={`steps${allDone ? ' all' : ''}`} aria-live="polite">
          <div className="dots" aria-hidden="true">
            {daily.map((h, i) => (
              <i key={h.id} className={i < doneDaily ? 'on' : ''} style={{ '--i': i / Math.max(1, daily.length - 1) } as React.CSSProperties} />
            ))}
          </div>
          <p>
            <b>{allDone ? 'All your daily steps are done' : `${doneDaily} of ${daily.length} daily steps`}</b>
            <small>{allDone ? 'Rest easy, you earned it' : `${daily.length - doneDaily} to go`}</small>
          </p>
        </section>
      )}

      {active.length === 0 && <p className="empty">No habits on this day. Add one from the Habits tab.</p>}

      {!signedIn && <button className="link" onClick={openSettings}>Sign in to save your steps and get reminders</button>}

      {SECTIONS.map(({ period, title, pastTitle }) => {
        const list = active.filter((h) => spanAt(h, day)!.period === period)
        if (!list.length) return null
        const met = list.filter((h) => {
          const { from, to } = periodOf(day, period)
          return countDone(logs, h.id, from, to) >= spanAt(h, day)!.target
        }).length
        const current = periodOf(day, period).to >= today
        return (
          <section key={period}>
            <div className="section-head">
              <h2>{current ? title : pastTitle}</h2>
              <small>{met} of {list.length} {period === 'day' ? 'done' : 'goals met'}</small>
            </div>
            <ul className="cards">
              {list.map((h) => (
                <HabitRow key={h.id} habit={h} logs={logs} day={day} today={today} onToggle={() => toggle(h.id, day)} onOpen={() => openHabit(h.id)} shared={shared.has(h.id)} />
              ))}
            </ul>
          </section>
        )
      })}

      {adding && <HabitSheet habit={null} today={today} save={saveHabit} remove={deleteHabit} close={() => setAdding(false)} />}
    </>
  )
}

function HabitRow({ habit, logs, day, today, onToggle, onOpen, shared }: { habit: Habit; logs: AppData['logs']; day: Day; today: Day; onToggle: () => void; onOpen: () => void; shared: boolean }) {
  const { period, target, minutes } = spanAt(habit, day)!
  const done = isDone(logs, habit.id, day)
  const { from, to } = periodOf(day, period)
  const count = countDone(logs, habit.id, from, to)
  const left = target - count
  // Days still available to reach the goal, today included unless it is already used.
  const daysLeft = daysBetween(today, to) + (isDone(logs, habit.id, today) ? 0 : 1)

  let note = minutes ? `${minutes} min` : ''
  if (period !== 'day') {
    const status = left <= 0 ? 'Goal met' : `${count} of ${target}`
    const hint = day === today && left > 0 && left === daysLeft ? 'every day left counts' : note
    note = hint ? `${status} · ${hint}` : status
  }

  return (
    <li className={`split-row${done ? ' done' : ''}`}>
      <button className="habit" onClick={onOpen}>
        <HabitIcon habit={habit} />
        <span className="text">
          <b dir="auto">{habit.name}{shared && <Users className="shared-mark" aria-label="shared with a group" />}</b>
          {note && <small>{note}</small>}
          {period !== 'day' && (
            <span className="pips" aria-hidden="true">
              {Array.from({ length: Math.max(target, count) }, (_, i) => <i key={i} className={i < count ? 'on' : ''} />)}
            </span>
          )}
        </span>
      </button>
      <button className="tick-area" role="checkbox" aria-checked={done} aria-label={`${habit.name} done`} onClick={onToggle}>
        <span className="tick"><Icon name="check" /></span>
      </button>
    </li>
  )
}
