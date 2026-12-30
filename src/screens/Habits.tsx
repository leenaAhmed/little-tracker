import { useState } from 'react'
import { HabitIcon } from '../components/HabitIcon'
import { HabitSheet } from '../components/HabitSheet'
import { Icon } from '../components/Icon'
import { goalText } from '../components/format'
import { currentGoal, isPaused } from '../domain/habits'
import { GROUPS, type Day, type Habit } from '../domain/types'

interface Props {
  habits: Habit[]
  today: Day
  save: (h: Habit) => void
  remove: (id: string) => void
  openHabit: (id: string) => void
}

export function Habits({ habits, today, save, remove, openHabit }: Props) {
  const [adding, setAdding] = useState(false)
  const paused = habits.filter(isPaused)

  const row = (h: Habit) => (
    <li key={h.id}>
      <button className={`habit g-${h.group}`} onClick={() => openHabit(h.id)}>
        <HabitIcon habit={h} />
        <span className="text">
          <b dir="auto">{h.name}</b>
          <small>{goalText(currentGoal(h))}</small>
        </span>
        <Icon name="right" />
      </button>
    </li>
  )

  return (
    <>
      <header className="top split">
        <h1>Habits</h1>
        <button className="primary" onClick={() => setAdding(true)}><Icon name="plus" /> Add habit</button>
      </header>
      {GROUPS.map((g) => {
        const list = habits.filter((h) => h.group === g.id && !isPaused(h))
        return list.length > 0 && (
          <section key={g.id}>
            <h2>{g.name}</h2>
            <ul className="cards">{list.map(row)}</ul>
          </section>
        )
      })}
      {paused.length > 0 && (
        <section className="paused">
          <h2>Paused</h2>
          <ul className="cards">{paused.map(row)}</ul>
        </section>
      )}
      {adding && (
        <HabitSheet habit={null} today={today} save={save} remove={remove} close={() => setAdding(false)} />
      )}
    </>
  )
}
