import type { ReactNode } from 'react'
import { goalText } from '../../components/format'
import { Glyph } from '../../components/HabitIcon'
import { categoryOf } from '../../domain/categories'
import { sharedGoal, type SharedHabit, type Standing } from '../../domain/groups'
import { Face } from './Face'

interface Props {
  habits: SharedHabit[]
  board: Standing[]
  me: string
  /** Replaces who did it today, while managing. */
  action?: (h: SharedHabit) => ReactNode
}

export function SharedHabits({ habits, board, me, action }: Props) {
  return (
    <ul className="cards">
      {habits.map((h) => (
        <li key={h.id} className="shared-row">
          <span className={`tile g-${categoryOf({ id: h.key, group: h.category })}`}><Glyph name={h.icon} /></span>
          <span className="text"><b dir="auto">{h.name}</b><small>{goalText(sharedGoal(h))}</small></span>
          {action ? action(h) : <DoneBy people={board.filter((s) => s.doneToday.includes(h.id))} me={me} />}
        </li>
      ))}
    </ul>
  )
}

const DoneBy = ({ people, me }: { people: Standing[]; me: string }) => (
  <span className="faces" role="img" aria-label={people.length ? `Done today by ${people.map((s) => s.name).join(', ')}` : 'Nobody yet today'}>
    {people.length ? people.slice(0, 4).map((s) => <Face key={s.id} name={s.name} me={s.id === me} />) : <small>Not yet</small>}
  </span>
)
