import { useState } from 'react'
import { HabitIcon } from '../../components/HabitIcon'
import { DayNote } from './DayNote'
import { HabitSheet } from './HabitSheet'
import { PauseOrDelete } from './PauseOrDelete'
import { Icon } from '../../components/Icon'
import { frequencyText, percent } from '../../components/format'
import { toggle } from '../../data/actions'
import { useLittle } from '../../data/store'
import { addDays, format } from '../../domain/dates'
import { currentGoal, isPaused } from '../../domain/habits'
import { isDone, monthScore, ratio, spanAt, streak } from '../../domain/progress'
import { CATEGORIES, categoryOf } from '../../domain/categories'
import type { Day, Habit } from '../../domain/types'

interface Props {
  habit: Habit
  today: Day
  day: Day
  backLabel: string
  back: () => void
}

const UNIT = { day: 'day', week: 'week', month: 'month' }

export function HabitDetails({ habit, today, day, backLabel, back }: Props) {
  const { logs } = useLittle().data
  const [editing, setEditing] = useState(false)
  const goal = currentGoal(habit)
  const paused = isPaused(habit)
  const done = isDone(logs, habit.id, day)
  const active = !!spanAt(habit, day)
  const when = day === today ? 'today' : `on ${format(day, { day: 'numeric', month: 'short' })}`
  const run = streak(habit, logs, today)
  const score = monthScore(habit, logs, day, today)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

  return (
    <>
      <header className="bar-top">
        <button className="link" onClick={back}><Icon name="left" />{backLabel}</button>
        <button className="link" onClick={() => setEditing(true)}>Edit</button>
      </header>

      <section className={`identity g-${categoryOf(habit)}`}>
        <HabitIcon habit={habit} />
        <h1 dir="auto">{habit.name}</h1>
        <p>
          <span className="tag">{CATEGORIES.find((c) => c.id === categoryOf(habit))!.name}</span>
          {paused ? <span className="tag plain">Paused</span>
            : done ? <span className="tag done">Done {when}</span>
            : day !== today && <span className="tag plain">{format(day, { day: 'numeric', month: 'short' })}</span>}
        </p>
        {active && <input className="done-switch" type="checkbox" role="switch" aria-label={`Done ${when}`} checked={done} onChange={() => toggle(habit.id, day)} />}
      </section>

      <section>
        <div className="section-head"><h2>Progress</h2></div>
        <dl className="cards rows">
          <div><dt>How often</dt><dd>{frequencyText(goal)}</dd></div>
          {goal.minutes && <div><dt>Each time</dt><dd>{goal.minutes} min</dd></div>}
          <div><dt>Streak</dt><dd className="good">{run ? `${run} ${UNIT[goal.period]}${run === 1 ? '' : 's'}` : 'Starts with the next one'}</dd></div>
          <div><dt>{format(day, { month: 'long' })}</dt><dd>{score.target ? `${percent(ratio(score))} (${score.done} of ${score.target})` : 'In progress'}</dd></div>
        </dl>
      </section>

      <section>
        <div className="section-head"><h2>Last 7 days</h2><small>Tap to change</small></div>
        <div className="cards week">
          {week.map((d) => (
            <button
              key={d}
              aria-pressed={isDone(logs, habit.id, d)}
              aria-label={format(d, { weekday: 'long', day: 'numeric', month: 'long' })}
              disabled={!spanAt(habit, d)}
              onClick={() => toggle(habit.id, d)}
            >
              <span>{format(d, { weekday: 'short' })}</span>
              <i className="tick"><Icon name="check" /></i>
            </button>
          ))}
        </div>
      </section>

      {active && <DayNote habit={habit} today={today} day={day} />}
      <PauseOrDelete habit={habit} today={today} />
      {editing && <HabitSheet habit={habit} today={today} close={() => setEditing(false)} />}
    </>
  )
}
