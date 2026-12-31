import { useState } from 'react'
import { IconPicker } from './IconPicker'
import { PauseOrDelete } from './PauseOrDelete'
import { SpeakSheet } from './SpeakSheet'
import { Mic } from 'lucide-react'
import { Sheet } from '../../components/Sheet'
import { Stepper } from '../../components/Stepper'
import { TimeRow } from '../../components/TimeRow'
import { saveHabit } from '../../data/actions'
import { changeGoal, currentGoal, isPaused, type Goal } from '../../domain/habits'
import { CATEGORIES, categoryOf, inCategory } from '../../domain/categories'
import type { CategoryId, Day, Habit, Period } from '../../domain/types'

interface Props {
  /** Left out for a new habit. */
  habit?: Habit
  today: Day
  close: () => void
}

const PERIODS: { id: Period; label: string; max: number }[] = [
  { id: 'day', label: 'Every day', max: 1 },
  { id: 'week', label: 'Weekly', max: 7 },
  { id: 'month', label: 'Monthly', max: 28 },
]

export function HabitSheet({ habit, today, close }: Props) {
  const goal: Goal = habit ? currentGoal(habit) : { period: 'day', target: 1 }
  const [name, setName] = useState(habit?.name ?? '')
  const [icon, setIcon] = useState(habit?.icon ?? 'sprout')
  const [category, setCategory] = useState<CategoryId>(habit ? categoryOf(habit) : 'learning')
  const [period, setPeriod] = useState(goal.period)
  const [target, setTarget] = useState(goal.target)
  const [minutes, setMinutes] = useState(goal.minutes ?? 0)
  const [remindAt, setRemindAt] = useState(habit?.remindAt ?? null)
  const [speaking, setSpeaking] = useState(false)
  const paused = habit ? isPaused(habit) : false
  const max = PERIODS.find((p) => p.id === period)!.max

  if (speaking) return <SpeakSheet today={today} start={name} close={close} />

  const submit = () => {
    const next: Goal = { period, target, minutes: minutes || undefined }
    const details = { name: name.trim(), icon, ...inCategory(category), remindAt: remindAt ?? undefined }
    saveHabit(
      habit
        ? { ...(paused ? habit : changeGoal(habit, next, today)), ...details }
        : { id: crypto.randomUUID(), ...details, spans: [{ ...next, from: today }] },
    )
    close()
  }

  return (
    <Sheet title={habit ? 'Edit habit' : 'New habit'} action="Save" disabled={!name.trim()} submit={submit} close={close}>
      {!habit && <button type="button" className="soft speak" onClick={() => setSpeaking(true)}><Mic aria-hidden="true" />Just say it</button>}
      <div className="name-row">
        <IconPicker value={icon} category={category} onChange={setIcon} />
        <label>Name<input dir="auto" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder="Read a book" maxLength={60} required /></label>
      </div>

      <fieldset>
        <legend>Category</legend>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`g-${c.id}`} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.name}</button>
          ))}
        </div>
      </fieldset>

      {!paused && (
        <>
          <fieldset>
            <legend>How often</legend>
            <div className="segments">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={period === p.id}
                  onClick={() => {
                    setPeriod(p.id)
                    setTarget(Math.min(target, p.max))
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>
          {period !== 'day' && (
            <Stepper label={period === 'week' ? 'Days a week' : 'Times a month'} value={target} min={1} max={max} step={1} onChange={setTarget} />
          )}
          <Stepper label="Minutes each time" value={minutes} min={0} max={240} step={5} empty="Not set" onChange={setMinutes} />
          <TimeRow label="Remind me" hint="Needs reminders on, from the bell in Today" value={remindAt} fallback="19:00" onChange={setRemindAt} />
          {habit && <p className="hint">A new goal starts today. Past days keep the old one.</p>}
        </>
      )}

      {habit && <PauseOrDelete habit={habit} today={today} close={close} />}
    </Sheet>
  )
}
