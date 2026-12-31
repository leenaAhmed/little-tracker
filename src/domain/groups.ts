import { addDays } from './dates.ts'
import { currentGoal, isPaused, type Goal } from './habits.ts'
import type { CategoryId, Day, GroupId, Habit } from './types.ts'

export interface SharedHabit {
  id: string
  key: string
  name: string
  icon: string
  /** Read it with sharedCategory. */
  category: GroupId | CategoryId
  period: 'day' | 'week'
  target: number
  minutes: number | null
  /** My own habit that counts for this one. */
  mine: string | null
}

export interface Group {
  id: string
  name: string
  code: string
  owner: string
  members: { id: string; name: string }[]
  habits: SharedHabit[]
  done: { member: string; habit: string; day: Day }[]
}

export interface Standing {
  id: string
  name: string
  /** Steps toward the shared goals this week; extra days don't count. */
  steps: number
  rank: number
  doneToday: string[]
  /** Daily habits still open today. */
  leftToday: number
}

const weekly = (h: SharedHabit) => (h.period === 'day' ? 7 : h.target)

export const weekTotal = (g: Group) => g.habits.reduce((n, h) => n + weekly(h), 0)

/** Everyone's week, best first. Equal steps share a place. */
export function standings(g: Group, weekFrom: Day, today: Day): Standing[] {
  const weekTo = addDays(weekFrom, 6)
  const list = g.members.map(({ id, name }) => {
    const mine = g.done.filter((d) => d.member === id)
    const steps = g.habits.reduce(
      (n, h) => n + Math.min(weekly(h), mine.filter((d) => d.habit === h.id && d.day >= weekFrom && d.day <= weekTo).length),
      0,
    )
    const doneToday = mine.filter((d) => d.day === today).map((d) => d.habit)
    const leftToday = g.habits.filter((h) => h.period === 'day' && !doneToday.includes(h.id)).length
    return { id, name, steps, doneToday, leftToday, rank: 0 }
  })
  list.sort((a, b) => b.steps - a.steps)
  return list.map((s) => ({ ...s, rank: 1 + list.filter((o) => o.steps > s.steps).length }))
}

export const sharedGoal = (h: SharedHabit): Goal => ({ period: h.period, target: h.period === 'day' ? 1 : h.target, minutes: h.minutes ?? undefined })

/** Monthly habits don't fit a weekly challenge. */
export const canShare = (h: Habit) => currentGoal(h).period !== 'month'

/** A habit I already have that fits a shared one: the same built-in habit, or the same name. */
export const findMatch = (habits: Habit[], shared: SharedHabit): Habit | undefined =>
  habits.find((h) => !isPaused(h) && (h.id === shared.key || h.name.trim().toLowerCase() === shared.name.trim().toLowerCase()))
