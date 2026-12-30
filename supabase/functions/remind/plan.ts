import { daysBetween } from '../../../src/domain/dates.ts'
import { isOpen, needsToday, spanAt } from '../../../src/domain/progress.ts'
import type { AppData, Day, Habit } from '../../../src/domain/types.ts'
import { habitMessage, nightMessage, type Message, type Voice } from './messages.ts'

export interface Settings {
  nudge_at: string | null
  night_at: string | null
  /** Empty for people who turned reminders on before there was a choice. */
  voice?: Voice | null
}
export interface Reminder extends Message {
  /** One of each kind goes out per day. */
  kind: string
  /** Habits left today, for the app icon. */
  badge: number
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

/** Goes up by one a day, so messages take turns. */
export const turnOf = (today: Day) => daysBetween('2026-01-01', today) + 3650

export function plan(data: Pick<AppData, 'habits' | 'logs'>, settings: Settings, today: Day, now: string): Reminder[] {
  const { habits, logs } = data
  const turn = turnOf(today)
  const left = needsToday(habits, logs, today)
  const badge = left.length
  const voice = settings.voice ?? 'f'
  const out: Reminder[] = []
  const minutes = (h: Habit) => spanAt(h, today)?.minutes

  habits.forEach((h, i) => {
    if (isDue(h.remindAt, now) && isOpen(h, logs, today)) {
      out.push({ kind: `habit:${h.id}`, badge, ...habitMessage(h, minutes(h), turn + i, voice) })
    }
  })

  if (left.length && isDue(settings.nudge_at, now)) {
    // Habits with their own time already get their own reminder.
    const pool = left.filter((h) => !h.remindAt)
    if (pool.length) {
      const h = pool[turn % pool.length]
      out.push({ kind: 'nudge', badge, ...habitMessage(h, minutes(h), Math.floor(turn / pool.length), voice) })
    }
  }
  if (left.length && isDue(settings.night_at, now)) out.push({ kind: 'night', badge, ...nightMessage(left, turn, voice) })
  return out
}
