import { Users } from 'lucide-react'
import { HabitIcon } from '../../components/HabitIcon'
import { Icon } from '../../components/Icon'
import { daysBetween, periodOf } from '../../domain/dates'
import { countDone, isDone, spanAt } from '../../domain/progress'
import type { AppData, Day, Habit } from '../../domain/types'

interface Props {
  habit: Habit
  logs: AppData['logs']
  day: Day
  today: Day
  /** Counts for a group too. */
  shared: boolean
  onToggle: () => void
  onOpen: () => void
}

/** What to say under the name: progress toward a weekly or monthly goal, then a hint. */
function describe({ habit, logs, day, today }: Pick<Props, 'habit' | 'logs' | 'day' | 'today'>, count: number): string {
  const { period, target, minutes } = spanAt(habit, day)!
  const time = minutes ? `${minutes} min` : ''
  if (period === 'day') return time
  const left = target - count
  // Days still available to reach the goal, today included unless it is already used.
  const daysLeft = daysBetween(today, periodOf(day, period).to) + (isDone(logs, habit.id, today) ? 0 : 1)
  const tight = day === today && left > 0 && left === daysLeft
  return [left <= 0 ? 'Goal met' : `${count} of ${target}`, tight ? 'every day left counts' : time].filter(Boolean).join(' · ')
}

export function HabitRow({ habit, logs, day, today, shared, onToggle, onOpen }: Props) {
  const { period, target } = spanAt(habit, day)!
  const { from, to } = periodOf(day, period)
  const done = isDone(logs, habit.id, day)
  const count = countDone(logs, habit.id, from, to)
  const note = describe({ habit, logs, day, today }, count)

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
