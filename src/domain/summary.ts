import { addDays, monthEnd } from './dates.ts'
import { dayRatio, isDone, overallRatio, spanAt } from './progress.ts'
import type { AppData, Day, Habit } from './types.ts'

export interface Totals {
  steps: number
  /** Days with at least one step. */
  activeDays: number
  /** Most days in a row that one daily habit was kept up. */
  streak: number
}

export interface MonthSummary extends Totals {
  month: Day
  /** How many goals were met; null before any was finished. */
  ratio: number | null
  /** Each day so far, from 0 (nothing) to 4 (every daily habit). Days to come are null. */
  days: (0 | 1 | 2 | 3 | 4 | null)[]
  /** Habits done at least once, most often first. */
  habits: { habit: Habit; times: number }[]
}

function longestRun(habit: Habit, logs: AppData['logs'], from: Day, to: Day): number {
  let best = 0
  let run = 0
  for (let d = from; d <= to; d = addDays(d, 1)) {
    run = spanAt(habit, d)?.period === 'day' && isDone(logs, habit.id, d) ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

function totals({ habits, logs }: AppData, from: Day, to: Day): Totals {
  const known = new Set(habits.map((h) => h.id))
  const perDay = Object.entries(logs).filter(([d]) => d >= from && d <= to).map(([, ids]) => ids.filter((id) => known.has(id)).length)
  return {
    steps: perDay.reduce((a, b) => a + b, 0),
    activeDays: perDay.filter(Boolean).length,
    streak: Math.max(0, ...habits.map((h) => longestRun(h, logs, from, to))),
  }
}

export function allTime(data: AppData, today: Day): Totals {
  const first = Object.keys(data.logs).filter((d) => data.logs[d].length).sort()[0]
  return first ? totals(data, first, today) : { steps: 0, activeDays: 0, streak: 0 }
}

export function monthSummary(data: AppData, month: Day, today: Day): MonthSummary {
  const { habits, logs } = data
  const last = monthEnd(month)
  const end = last < today ? last : today
  const days: MonthSummary['days'] = []
  for (let d = month; d <= last; d = addDays(d, 1)) {
    // A weekly habit on a day without daily ones is still a step.
    const any = habits.some((h) => isDone(logs, h.id, d))
    days.push(d > today ? null : (Math.max(any ? 1 : 0, Math.ceil((dayRatio(habits, logs, d) ?? 0) * 4)) as 0 | 1 | 2 | 3 | 4))
  }
  const times = (h: Habit) => Object.entries(logs).filter(([d, ids]) => d >= month && d <= end && ids.includes(h.id)).length
  return {
    ...totals(data, month, end),
    month,
    ratio: overallRatio(habits, logs, month, today),
    days,
    habits: habits.map((habit) => ({ habit, times: times(habit) })).filter((h) => h.times).sort((a, b) => b.times - a.times),
  }
}
