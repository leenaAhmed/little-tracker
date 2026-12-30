import { currentGoal } from '../domain/habits'
import type { Habit } from '../domain/types'
import { goalText } from './format'
import { HabitIcon } from './HabitIcon'
import { Icon } from './Icon'

export function HabitChecklist({ habits, picked, onChange }: { habits: Habit[]; picked: string[]; onChange: (ids: string[]) => void }) {
  return (
    <ul className="cards">
      {habits.map((h) => (
        <li key={h.id}>
          <label className="pick">
            <input
              type="checkbox"
              checked={picked.includes(h.id)}
              onChange={(e) => onChange(e.target.checked ? [...picked, h.id] : picked.filter((id) => id !== h.id))}
            />
            <HabitIcon habit={h} />
            <span className="text">
              <b dir="auto">{h.name}</b>
              <small>{goalText(currentGoal(h))}</small>
            </span>
            <span className="tick"><Icon name="check" /></span>
          </label>
        </li>
      ))}
    </ul>
  )
}
