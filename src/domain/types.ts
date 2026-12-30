export type Period = 'day' | 'week' | 'month'
/** The first version's categories, still on older habits; see categories.ts. */
export type GroupId = 'quran' | 'learning' | 'care' | 'out'
export type CategoryId = 'faith' | 'learning' | 'health' | 'care' | 'people' | 'life'

/** Calendar day as YYYY-MM-DD in the user's local time. */
export type Day = string

/**
 * A goal the habit had for a stretch of time. Changing a goal closes the current
 * span and opens a new one; pausing closes it. Past months keep the goal they had.
 */
export interface Span {
  from: Day
  /** Last day included. Missing while the span is open. */
  to?: Day
  period: Period
  target: number
  minutes?: number
}

export interface Habit {
  id: string
  name: string
  /** A name from the ICONS list. */
  icon: string
  group: GroupId
  /** Read it with categoryOf: older habits have only a group. */
  category?: CategoryId
  spans: Span[]
  /** Reminder time as HH:MM, on days it still needs doing. */
  remindAt?: string
}

export interface AppData {
  version: 1
  habits: Habit[]
  /** For each day, the ids of the habits done. */
  logs: Record<Day, string[]>
  /** Notes by day, then habit id. */
  notes?: Record<Day, Record<string, string>>
}
