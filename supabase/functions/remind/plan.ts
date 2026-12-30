import { daysBetween, periodOf } from '../../../src/domain/dates.ts'
import { countDone, isDone, spanAt } from '../../../src/domain/progress.ts'
import type { AppData, Day, Habit } from '../../../src/domain/types.ts'
import { habitMessage, nightMessage, type Message } from './messages.ts'

export interface Settings {
  nudge_at: string | null
  night_at: string | null
}
export interface Reminder extends Message {
  /** One of each kind goes out per day. */
  kind: string
}

/** A reminder still goes out this many minutes late, for example after a slow scheduler run. */
const WINDOW = 30

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const isDue = (at: string | null | undefined, now: string) => {
  if (!at) return false
  const late = minutesOf(now) - minutesOf(at)
  return late >= 0 && late < WINDOW
}

/** Local day and time in a time zone. */
export function localNow(date: Date, timeZone: string): { today: Day; time: string } {
  const text = new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle: 'short', timeStyle: 'short' }).format(date)
  return { today: text.slice(0, 10), time: text.slice(11, 16) }
}

/** Not done today, and its goal for the day, week or month isn't met yet. */
const isOpen = (h: Habit, logs: AppData['logs'], today: Day) => {
  const span = spanAt(h, today)
  if (!span || isDone(logs, h.id, today)) return false
  const { from, to } = periodOf(today, span.period)
  return countDone(logs, h.id, from, to) < span.target
}

/** Daily habits, plus weekly and monthly ones that can't afford to skip today. */
const needsToday = (h: Habit, logs: AppData['logs'], today: Day) => {
  if (!isOpen(h, logs, today)) return false
  const { period, target } = spanAt(h, today)!
  const { from, to } = periodOf(today, period)
  return target - countDone(logs, h.id, from, to) >= daysBetween(today, to) + 1
}

export function plan(data: Pick<AppData, 'habits' | 'logs'>, settings: Settings, today: Day, now: string): Reminder[] {
  const { habits, logs } = data
  const turn = daysBetween('2026-01-01', today) + 3650
  const out: Reminder[] = []
  const minutes = (h: Habit) => spanAt(h, today)?.minutes

  habits.forEach((h, i) => {
    if (isDue(h.remindAt, now) && isOpen(h, logs, today)) {
      out.push({ kind: `habit:${h.id}`, ...habitMessage(h, minutes(h), turn + i) })
    }
  })

  const left = habits.filter((h) => needsToday(h, logs, today))
  if (left.length && isDue(settings.nudge_at, now)) {
    // Habits with their own time already get their own reminder.
    const pool = left.filter((h) => !h.remindAt)
    if (pool.length) {
      const h = pool[turn % pool.length]
      out.push({ kind: 'nudge', ...habitMessage(h, minutes(h), Math.floor(turn / pool.length)) })
    }
  }
  if (left.length && isDue(settings.night_at, now)) out.push({ kind: 'night', ...nightMessage(left, turn) })
  return out
}
