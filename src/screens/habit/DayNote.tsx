import { setNote } from '../../data/actions'
import { useLittle } from '../../data/store'
import { isQuran } from '../../domain/categories'
import { format } from '../../domain/dates'
import type { Day, Habit } from '../../domain/types'

/** A line about the day, such as where you stopped, with the previous one for reference. */
export function DayNote({ habit, today, day }: { habit: Habit; today: Day; day: Day }) {
  const { notes = {} } = useLittle().data
  const saved = notes[day]?.[habit.id] ?? ''
  const lastDay = Object.keys(notes).filter((d) => d < day && notes[d][habit.id]).sort().pop()

  return (
    <section>
      <label className="note">
        <span>Note for {day === today ? 'today' : format(day, { day: 'numeric', month: 'long' })}</span>
        <input
          key={`${day}:${saved}`}
          dir="auto"
          autoComplete="off"
          defaultValue={saved}
          maxLength={120}
          placeholder={isQuran(habit) ? 'Al-Mulk, ayah 1 to 10' : 'Where did you stop?'}
          enterKeyHint="done"
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={(e) => e.target.value.trim() !== saved && setNote(habit.id, day, e.target.value.trim())}
        />
      </label>
      {lastDay && (
        <p className="last-note">
          <small>Last note, {format(lastDay, { day: 'numeric', month: 'short' })}</small>
          <span dir="auto">{notes[lastDay][habit.id]}</span>
        </p>
      )}
    </section>
  )
}
