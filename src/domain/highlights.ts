import { addDays, addMonths } from './dates.ts'
import { isDone, monthScore, overallRatio, ratio, spanAt } from './progress.ts'
import type { AppData, Day, Habit } from './types.ts'

export interface HabitTotal {
  habit: Habit
  times: number
  minutes: number
  /** Average of the monthly ratios. */
  average: number | null
  /** Latest month minus earliest month, in ratio points. */
  change: number | null
}

export interface Highlights {
  months: { month: Day; ratio: number | null }[]
  totals: HabitTotal[]
  times: number
  minutes: number
  activeDays: number
  best?: { month: Day; ratio: number }
  steadiest?: HabitTotal
  improved?: HabitTotal
}

export function highlights(data: AppData, today: Day, count = 6): Highlights {
  const { habits, logs } = data
  const list = Array.from({ length: count }, (_, i) => addMonths(today, i - count + 1))
  const months = list.map((month) => ({ month, ratio: overallRatio(habits, logs, month, today) }))

  const totals = habits.map((habit): HabitTotal => {
    let times = 0
    let minutes = 0
    for (let d = list[0]; d <= today; d = addDays(d, 1)) {
      if (!isDone(logs, habit.id, d)) continue
      times++
      minutes += spanAt(habit, d)?.minutes ?? 0
    }
    const ratios = list.map((m) => ratio(monthScore(habit, logs, m, today))).filter((r) => r !== null)
    return {
      habit,
      times,
      minutes,
      average: ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null,
      change: ratios.length > 1 ? ratios[ratios.length - 1] - ratios[0] : null,
    }
  })

  const top = <T>(items: T[], value: (t: T) => number) =>
    items.reduce<T | undefined>((a, b) => (a === undefined || value(b) > value(a) ? b : a), undefined)
  const scored = months.filter((m): m is { month: Day; ratio: number } => !!m.ratio)

  return {
    months,
    totals,
    times: totals.reduce((n, t) => n + t.times, 0),
    minutes: totals.reduce((n, t) => n + t.minutes, 0),
    activeDays: Object.entries(logs).filter(([d, ids]) => d >= list[0] && d <= today && ids.length).length,
    // With a single month there is nothing to compare yet.
    best: scored.length > 1 ? top(scored, (m) => m.ratio) : undefined,
    steadiest: top(totals.filter((t) => t.average), (t) => t.average!),
    improved: top(totals.filter((t) => t.change !== null && t.change >= 0.05), (t) => t.change!),
  }
}
