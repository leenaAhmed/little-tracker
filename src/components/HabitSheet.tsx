import { useEffect, useRef, useState } from 'react'
import { changeGoal, currentGoal, isPaused, pause, resume, type Goal } from '../domain/habits'
import { GROUPS, type Day, type GroupId, type Habit, type Period } from '../domain/types'
import { TimeRow } from '../screens/Settings'
import { Icon } from './Icon'

interface Props {
  habit: Habit | null
  today: Day
  save: (h: Habit) => void
  remove: (id: string) => void
  close: () => void
}

const PERIODS: { id: Period; label: string; max: number }[] = [
  { id: 'day', label: 'Every day', max: 1 },
  { id: 'week', label: 'Weekly', max: 7 },
  { id: 'month', label: 'Monthly', max: 28 },
]

export function HabitSheet({ habit, today, save, remove, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const goal: Goal = habit ? currentGoal(habit) : { period: 'day', target: 1 }
  const [name, setName] = useState(habit?.name ?? '')
  const [emoji, setEmoji] = useState(habit?.emoji ?? '🌱')
  const [group, setGroup] = useState<GroupId>(habit?.group ?? 'learning')
  const [period, setPeriod] = useState(goal.period)
  const [target, setTarget] = useState(goal.target)
  const [minutes, setMinutes] = useState(goal.minutes ?? 0)
  const [remindAt, setRemindAt] = useState(habit?.remindAt ?? null)
  const [confirming, setConfirming] = useState(false)
  const paused = habit ? isPaused(habit) : false
  const max = PERIODS.find((p) => p.id === period)!.max

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: Goal = { period, target, minutes: minutes || undefined }
    const details = { name: name.trim(), emoji: emoji.trim() || '🌱', group, remindAt: remindAt ?? undefined }
    save(
      habit
        ? { ...(paused ? habit : changeGoal(habit, next, today)), ...details }
        : { id: crypto.randomUUID(), ...details, spans: [{ ...next, from: today }] },
    )
    close()
  }

  return (
    <dialog ref={dialog} onClose={close} onClick={(e) => e.target === dialog.current && close()} aria-labelledby="sheet-title">
      <form onSubmit={submit}>
        <header>
          <button type="button" className="link" onClick={close}>Cancel</button>
          <h2 id="sheet-title">{habit ? 'Edit habit' : 'New habit'}</h2>
          <button className="link strong" disabled={!name.trim()}>Save</button>
        </header>

        <div className="field name-row">
          <label>Icon<input className="emoji-input" value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={8} /></label>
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

        {habit && (
          <div className="more">
            <button
              type="button"
              onClick={() => {
                save(paused ? resume(habit, today) : pause(habit, today))
                close()
              }}
            >
              {paused ? 'Resume habit' : 'Pause habit'}
            </button>
            {confirming ? (
              <div className="confirm" role="alert">
                <p>Delete this habit and all its history?</p>
                <button type="button" onClick={() => setConfirming(false)}>Keep it</button>
                <button type="button" className="danger" onClick={() => { remove(habit.id); close() }}>Delete forever</button>
              </div>
            ) : (
              <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete habit</button>
            )}
          </div>
        )}
      </form>
    </dialog>
  )
}

function Stepper({ label, value, min, max, step, empty, onChange }: { label: string; value: number; min: number; max: number; step: number; empty?: string; onChange: (n: number) => void }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" className="round" aria-label="Less" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}><Icon name="minus" /></button>
      <output>{value === 0 && empty ? empty : value}</output>
      <button type="button" className="round" aria-label="More" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}><Icon name="plus" /></button>
    </div>
  )
}
