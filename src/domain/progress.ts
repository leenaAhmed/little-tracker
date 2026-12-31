import { addDays, daysBetween, monthEnd, monthStart, periodOf } from './dates.ts'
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

/** The days of a goal period that a span covers, with a smaller target when it covers only some. */
function activePart(span: Span, period: { from: Day; to: Day }): { start: Day; end: Day; target: number } {
  const start = period.from > span.from ? period.from : span.from
  const end = span.to && span.to < period.to ? span.to : period.to
  const active = daysBetween(start, end) + 1
  const length = daysBetween(period.from, period.to) + 1
  return { start, end, target: Math.max(1, Math.round((span.target * active) / length)) }
}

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
      const middle = addDays(from, Math.floor((daysBetween(from, to) + 1) / 2))
      const { start, end, target } = activePart(span, { from, to })
      if (middle >= first && middle <= last && start <= end && start <= today) {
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
    const period = periodOf(day, span.period)
    const { start, end, target } = activePart(span, period)
    if (countDone(logs, habit.id, start, end) >= target) {
      // A goal changed midway splits one period in two; count it once.
      if (start === period.from || !spanAt(habit, addDays(start, -1))) run++
    } else if (end < today) break
    day = addDays(start, -1)
  }
  return run
}

export interface GoalProgress {
  /** The goal on that day. */
  span: Span
  /** Last day of the goal period. */
  to: Day
  count: number
  /** Still to do; zero or less once the goal is met. */
  left: number
}

/** Where a habit stands in the day, week or month around `day`. Undefined when it wasn't active. */
export function goalProgress(habit: Habit, logs: Logs, day: Day): GoalProgress | undefined {
  const span = spanAt(habit, day)
  if (!span) return undefined
  const { from, to } = periodOf(day, span.period)
  const count = countDone(logs, habit.id, from, to)
  return { span, to, count, left: span.target - count }
}

/** Not done today, and its goal for the day, week or month isn't met yet. */
export function isOpen(habit: Habit, logs: Logs, today: Day): boolean {
  const progress = goalProgress(habit, logs, today)
  return !!progress && progress.left > 0 && !isDone(logs, habit.id, today)
}

/** Open daily habits, plus weekly and monthly ones that can't afford to skip today. */
export const needsToday = (habits: Habit[], logs: Logs, today: Day): Habit[] =>
  habits.filter((h) => {
    if (!isOpen(h, logs, today)) return false
    const { left, to } = goalProgress(h, logs, today)!
    return left >= daysBetween(today, to) + 1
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
