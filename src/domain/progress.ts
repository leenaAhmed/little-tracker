import { addDays, addMonths, daysBetween, monthEnd, monthStart, periodOf } from './dates.ts'
import type { AppData, Day, Habit, Span } from './types.ts'

type Logs = AppData['logs']

export const isDone = (logs: Logs, id: string, day: Day) => logs[day]?.includes(id) ?? false

export const spanAt = (habit: Habit, day: Day): Span | undefined =>
  habit.spans.find((s) => s.from <= day && (!s.to || day <= s.to))

export const countDone = (logs: Logs, id: string, from: Day, to: Day) => {
  let n = 0
  for (let d = from; d <= to; d = addDays(d, 1)) if (isDone(logs, id, d)) n++
  return n
}

export interface Score {
  done: number
  target: number
}

export const ratio = (s: Score): number | null => (s.target ? s.done / s.target : null)

/**
 * How much of its goal a habit met in a month, judged one goal period at a time.
 *
 * - Extra days in one week don't make up for a missed week.
 * - A week belongs to the month that holds its middle day.
 * - A period cut short (habit started, paused or changed midway) gets a smaller target.
 * - A period still running counts only once its goal is met, so an unfinished
 *   day, week or month never lowers the score.
 */
export function monthScore(habit: Habit, logs: Logs, month: Day, today: Day): Score {
  const first = monthStart(month)
  const last = monthEnd(month)
  const total: Score = { done: 0, target: 0 }

  for (const span of habit.spans) {
    let { from, to } = periodOf(first, span.period)
    while (from <= last && from <= today) {
      const length = daysBetween(from, to) + 1
      const middle = addDays(from, Math.floor(length / 2))
      const start = from > span.from ? from : span.from
      const end = span.to && span.to < to ? span.to : to
      if (middle >= first && middle <= last && start <= end && start <= today) {
        const active = daysBetween(start, end) + 1
        const target = Math.max(1, Math.round((span.target * active) / length))
        const done = Math.min(target, countDone(logs, habit.id, start, end))
        if (end < today || done === target) {
          total.done += done
          total.target += target
        }
      }
      ;({ from, to } = periodOf(addDays(to, 1), span.period))
    }
  }
  return total
}

/**
 * Goal periods met in a row, counting back from now: days, weeks or months.
 * The running period adds to the streak once met, and doesn't break it before that.
 */
export function streak(habit: Habit, logs: Logs, today: Day): number {
  const kind = spanAt(habit, today)?.period
  let run = 0
  let day = today
  for (let span = spanAt(habit, day); span && span.period === kind; span = spanAt(habit, day)) {
    const { from, to } = periodOf(day, span.period)
    const start = from > span.from ? from : span.from
    const end = span.to && span.to < to ? span.to : to
    const target = Math.max(1, Math.round((span.target * (daysBetween(start, end) + 1)) / (daysBetween(from, to) + 1)))
    if (countDone(logs, habit.id, start, end) >= target) {
      // A goal changed midway splits one period in two; count it once.
      if (start === from || !spanAt(habit, addDays(start, -1))) run++
    } else if (end < today) break
    day = addDays(start, -1)
  }
  return run
}

/** Not done today, and its goal for the day, week or month isn't met yet. */
export function isOpen(habit: Habit, logs: Logs, today: Day): boolean {
  const span = spanAt(habit, today)
  if (!span || isDone(logs, habit.id, today)) return false
  const { from, to } = periodOf(today, span.period)
  return countDone(logs, habit.id, from, to) < span.target
}

/** Open daily habits, plus weekly and monthly ones that can't afford to skip today. */
export const needsToday = (habits: Habit[], logs: Logs, today: Day): Habit[] =>
  habits.filter((h) => {
    if (!isOpen(h, logs, today)) return false
    const { period, target } = spanAt(h, today)!
    const { from, to } = periodOf(today, period)
    return target - countDone(logs, h.id, from, to) >= daysBetween(today, to) + 1
  })

/** Average across habits, so a daily habit doesn't outweigh a monthly one. */
export function overallRatio(habits: Habit[], logs: Logs, month: Day, today: Day): number | null {
  const all = habits.map((h) => ratio(monthScore(h, logs, month, today))).filter((r) => r !== null)
  return all.length ? all.reduce((a, b) => a + b, 0) / all.length : null
}

/** Share of the daily habits done on a day; null when there were none. */
export function dayRatio(habits: Habit[], logs: Logs, day: Day): number | null {
  const daily = habits.filter((h) => spanAt(h, day)?.period === 'day')
  return daily.length ? daily.filter((h) => isDone(logs, h.id, day)).length / daily.length : null
}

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
