import type { AppData, Day, Habit } from '../domain/types.ts'

/** Edits not yet in the cloud. The number goes up with each edit, so one made mid-upload isn't lost. */
export interface Pending {
  habits: Record<string, number>
  days: Record<Day, number>
}

export interface Remote {
  habits: { habit: Habit; deleted: boolean }[]
  logs: Record<Day, string[]>
  notes: Record<Day, Record<string, string>>
}

/**
 * Combines this device with the cloud. The cloud wins, except for edits still pending here.
 * On a first sign-in: an empty account takes everything from the device, and
 * an account with data keeps every step from both sides.
 */
export function merge(local: AppData, pending: Pending, remote: Remote, firstSync: boolean): { data: AppData; pending: Pending } {
  if (firstSync && !remote.habits.length) {
    return {
      data: local,
      pending: {
        habits: { ...Object.fromEntries(local.habits.map((h) => [h.id, 1])), ...pending.habits },
        days: { ...Object.fromEntries(Object.keys({ ...local.logs, ...local.notes }).map((d) => [d, 1])), ...pending.days },
      },
    }
  }

  const mine = new Map(local.habits.map((h) => [h.id, h]))
  const known = new Set(remote.habits.map((r) => r.habit.id))
  const habits = remote.habits.flatMap(({ habit, deleted }) => {
    if (habit.id in pending.habits) return mine.get(habit.id) ?? []
    return deleted ? [] : habit
  })
  habits.push(...local.habits.filter((h) => !known.has(h.id) && h.id in pending.habits))

  const logs = { ...remote.logs }
  const notes = { ...remote.notes }
  for (const day of Object.keys(pending.days)) {
    const here = local.logs[day] ?? []
    logs[day] = firstSync ? [...new Set([...(remote.logs[day] ?? []), ...here])] : here
    notes[day] = { ...(firstSync && remote.notes[day]), ...local.notes?.[day] }
  }
  return { data: { ...local, habits, logs, notes }, pending }
}
