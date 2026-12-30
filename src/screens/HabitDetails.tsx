import { useState } from 'react'
import { HabitIcon } from '../components/HabitIcon'
import { HabitSheet } from '../components/HabitSheet'
import { Icon } from '../components/Icon'
import { frequencyText, percent } from '../components/format'
import { deleteHabit, saveHabit, setNote, toggle } from '../data/little'
import { addDays, format } from '../domain/dates'
import { currentGoal, isPaused } from '../domain/habits'
import { isDone, monthScore, ratio, spanAt, streak } from '../domain/progress'
import { GROUPS, type AppData, type Day, type Habit } from '../domain/types'

interface Props {
  habit: Habit
  data: AppData
  today: Day
  day: Day
  backLabel: string
  back: () => void
}

const UNIT = { day: 'day', week: 'week', month: 'month' }

export function HabitDetails({ habit, data, today, day, backLabel, back }: Props) {
  const { logs, notes } = data
  const [editing, setEditing] = useState(false)
  const goal = currentGoal(habit)
  const paused = isPaused(habit)
  const done = isDone(logs, habit.id, day)
  const active = !!spanAt(habit, day)
  const when = day === today ? 'today' : `on ${format(day, { day: 'numeric', month: 'short' })}`
  const run = streak(habit, logs, today)
  const score = monthScore(habit, logs, day, today)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const saved = notes?.[day]?.[habit.id] ?? ''
  const lastDay = Object.keys(notes ?? {}).filter((d) => d < day && notes![d][habit.id]).sort().pop()

  return (
    <>
      <header className="bar-top">
        <button className="link" onClick={back}><Icon name="left" />{backLabel}</button>
        <button className="link" onClick={() => setEditing(true)}>Edit</button>
      </header>

      <section className={`identity g-${habit.group}`}>
        <HabitIcon habit={habit} />
        <h1 dir="auto">{habit.name}</h1>
        <p>
          <span className="tag">{GROUPS.find((g) => g.id === habit.group)!.name}</span>
          {paused ? <span className="tag plain">Paused</span> : done && <span className="tag done">Done {when}</span>}
        </p>
      </section>

      {active && (
        <button className="complete" aria-pressed={done} onClick={() => toggle(habit.id, day)}>
          <Icon name="check" />
          {done ? `Done ${when}` : `Mark as done${day === today ? '' : ` ${when}`}`}
        </button>
      )}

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

      {active && (
        <section>
          <label className="note">
            <span>Note for {day === today ? 'today' : format(day, { day: 'numeric', month: 'long' })}</span>
            <input
              key={`${day}:${saved}`}
              dir="auto"
              defaultValue={saved}
              maxLength={120}
              placeholder={habit.group === 'quran' ? 'Al-Mulk, ayah 1 to 10' : 'Where did you stop?'}
              enterKeyHint="done"
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              onBlur={(e) => e.target.value.trim() !== saved && setNote(habit.id, day, e.target.value.trim())}
            />
          </label>
          {lastDay && (
            <p className="last-note">
              <small>Last note, {format(lastDay, { day: 'numeric', month: 'short' })}</small>
              <span dir="auto">{notes![lastDay][habit.id]}</span>
            </p>
          )}
        </section>
      )}

      {editing && <HabitSheet habit={habit} today={today} save={saveHabit} remove={deleteHabit} close={() => setEditing(false)} />}
    </>
  )
}
