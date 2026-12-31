import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { toggle } from '../../data/actions'
import { useSharedIds } from '../../data/groups'
import { useLittle } from '../../data/store'
import { addDays, format, periodOf } from '../../domain/dates'
import { countDone, isDone, spanAt } from '../../domain/progress'
import type { Day, Period } from '../../domain/types'
import { HabitSheet } from '../habit/HabitSheet'
import { AccountCard } from './AccountCard'
import { DailySteps } from './DailySteps'
import { DayStrip } from './DayStrip'
import { FirstSteps } from './FirstSteps'
import { HabitRow } from './HabitRow'
import { RemindersCard } from './RemindersCard'

interface Props {
  today: Day
  /** The day on show: today, or an earlier one being looked at or fixed. */
  day: Day
  openDay: (d: Day) => void
  openHabit: (id: string) => void
  openReminders: () => void
  openSignIn: (how: 'existing' | 'new') => void
}

const SECTIONS: { period: Period; title: string; pastTitle: string }[] = [
  { period: 'day', title: 'Every day', pastTitle: 'Every day' },
  { period: 'week', title: 'This week', pastTitle: 'That week' },
  { period: 'month', title: 'This month', pastTitle: 'That month' },
]

export function Today({ today, day, openDay, openHabit, openReminders, openSignIn }: Props) {
  const { data } = useLittle()
  const { habits, logs } = data
  const shared = useSharedIds()
  const [adding, setAdding] = useState(false)

  if (!habits.length) return <FirstSteps today={today} openSignIn={() => openSignIn('existing')} />

  const active = habits.filter((h) => spanAt(h, day))
  const daily = active.filter((h) => spanAt(h, day)!.period === 'day')

  return (
    <>
      <header className="top split">
        <div>
          <h1>{day === today ? 'Today' : format(day, { weekday: 'long' })}</h1>
          <p>{format(day, { weekday: day === today ? 'long' : undefined, day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="actions">
          <button className="round" aria-label="Reminders" onClick={openReminders}><Icon name="bell" /></button>
          <button className="round" aria-label="Add habit" onClick={() => setAdding(true)}><Icon name="plus" /></button>
        </div>
      </header>

      <RemindersCard />
      <DayStrip data={data} today={today} day={day} openDay={openDay} />
      {day < addDays(today, -6) && <button className="link" onClick={() => openDay(today)}>Back to today</button>}
      {daily.length > 0 && <DailySteps done={daily.filter((h) => isDone(logs, h.id, day)).length} total={daily.length} />}
      {active.length === 0 && <p className="empty">No habits on this day. Add one from the Habits tab.</p>}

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
                <HabitRow
                  key={h.id}
                  habit={h}
                  logs={logs}
                  day={day}
                  today={today}
                  shared={shared.has(h.id)}
                  onToggle={() => toggle(h.id, day)}
                  onOpen={() => openHabit(h.id)}
                />
              ))}
            </ul>
          </section>
        )
      })}

      <AccountCard today={today} openSignIn={openSignIn} />
      {adding && <HabitSheet today={today} close={() => setAdding(false)} />}
    </>
  )
}
