import { useState } from 'react'
import { IconPicker } from './IconPicker'
import { PauseOrDelete } from './PauseOrDelete'
import { Sheet } from '../../components/Sheet'
import { Stepper } from '../../components/Stepper'
import { TimeRow } from '../../components/TimeRow'
import { saveHabit } from '../../data/actions'
import { changeGoal, currentGoal, isPaused, type Goal } from '../../domain/habits'
import { GROUPS, type Day, type GroupId, type Habit, type Period } from '../../domain/types'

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
  const [group, setGroup] = useState<GroupId>(habit?.group ?? 'learning')
  const [period, setPeriod] = useState(goal.period)
  const [target, setTarget] = useState(goal.target)
  const [minutes, setMinutes] = useState(goal.minutes ?? 0)
  const [remindAt, setRemindAt] = useState(habit?.remindAt ?? null)
  const paused = habit ? isPaused(habit) : false
  const max = PERIODS.find((p) => p.id === period)!.max

  const submit = () => {
    const next: Goal = { period, target, minutes: minutes || undefined }
    const details = { name: name.trim(), icon, group, remindAt: remindAt ?? undefined }
    saveHabit(
      habit
        ? { ...(paused ? habit : changeGoal(habit, next, today)), ...details }
        : { id: crypto.randomUUID(), ...details, spans: [{ ...next, from: today }] },
    )
    close()
  }

  return (
    <Sheet title={habit ? 'Edit habit' : 'New habit'} action="Save" disabled={!name.trim()} submit={submit} close={close}>
      <div className="name-row">
        <IconPicker value={icon} group={group} onChange={setIcon} />
        <label>Name<input dir="auto" value={name} onChange={(e) => setName(e.target.value)} placeholder="Read a book" maxLength={40} required /></label>
      </div>

      <fieldset>
        <legend>Group</legend>
        <div className="chips">
          {GROUPS.map((g) => (
            <button key={g.id} type="button" className={`g-${g.id}`} aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{g.name}</button>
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
          <TimeRow label="Remind me" hint="Needs reminders on in Settings" value={remindAt} fallback="19:00" onChange={setRemindAt} />
          {habit && <p className="hint">A new goal starts today. Past days keep the old one.</p>}
        </>
      )}

      {habit && <PauseOrDelete habit={habit} today={today} close={close} />}
    </Sheet>
  )
}
