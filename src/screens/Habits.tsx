import { useState } from 'react'
import { IdeasSheet } from './habit/IdeasSheet'
import { HabitIcon } from '../components/HabitIcon'
import { HabitSheet } from './habit/HabitSheet'
import { Icon } from '../components/Icon'
import { goalText } from '../components/format'
import { useLittle } from '../data/store'
import { currentGoal, isPaused } from '../domain/habits'
import { CATEGORIES, categoryOf } from '../domain/categories'
import type { Day, Habit } from '../domain/types'

interface Props {
  today: Day
  openHabit: (id: string) => void
}

export function Habits({ today, openHabit }: Props) {
  const { habits } = useLittle().data
  const [adding, setAdding] = useState(false)
  const [ideas, setIdeas] = useState(false)
  const paused = habits.filter(isPaused)

  const row = (h: Habit) => (
    <li key={h.id}>
      <button className={`habit g-${categoryOf(h)}`} onClick={() => openHabit(h.id)}>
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
      {CATEGORIES.map((c) => {
        const list = habits.filter((h) => categoryOf(h) === c.id && !isPaused(h))
        return list.length > 0 && (
          <section key={c.id}>
            <h2>{c.name}</h2>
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
      {!habits.length && <p className="empty">No habits yet. Add your own or start from an idea.</p>}
      <button className="soft" onClick={() => setIdeas(true)}>Browse ideas</button>
      {ideas && <IdeasSheet today={today} close={() => setIdeas(false)} />}
      {adding && (
        <HabitSheet today={today} close={() => setAdding(false)} />
      )}
    </>
  )
}
