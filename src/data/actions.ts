import type { AppData, Day, Habit } from '../domain/types.ts'
import { chime } from './sound.ts'
import { getState, setState } from './store.ts'
import { scheduleSync } from './sync.ts'

/** Every change a person makes goes through here: saved on the device, then marked for upload. */
function edit(next: Partial<AppData>, changed: { habits?: string[]; days?: Day[] }) {
  const { data, pending } = getState()
  setState({
    data: { ...data, ...next },
    pending: { habits: bump(pending.habits, changed.habits), days: bump(pending.days, changed.days) },
  })
  scheduleSync()
}

const bump = (map: Record<string, number>, keys: string[] = []) => ({
  ...map,
  ...Object.fromEntries(keys.map((k) => [k, (map[k] ?? 0) + 1])),
})

const without = <T>(map: Record<string, T> | undefined, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(map ?? {}).filter(([k]) => k !== key))

export function toggle(id: string, day: Day) {
  const { logs } = getState().data
  const ids = logs[day] ?? []
  const done = ids.includes(id)
  if (!done) chime()
  edit({ logs: { ...logs, [day]: done ? ids.filter((x) => x !== id) : [...ids, id] } }, { days: [day] })
}

export function setNote(id: string, day: Day, text: string) {
  const { notes } = getState().data
  const others = without(notes?.[day], id)
  edit({ notes: { ...notes, [day]: text ? { ...others, [id]: text } : others } }, { days: [day] })
}

export function addHabits(list: Habit[]) {
  edit({ habits: [...getState().data.habits, ...list] }, { habits: list.map((h) => h.id) })
}

/** Updates a habit, or adds it if it is new. */
export function saveHabit(habit: Habit) {
  const { habits } = getState().data
  if (!habits.some((h) => h.id === habit.id)) return addHabits([habit])
  edit({ habits: habits.map((h) => (h.id === habit.id ? habit : h)) }, { habits: [habit.id] })
}

export function deleteHabit(id: string) {
  const { habits, logs, notes } = getState().data
  const days = [...new Set([...Object.keys(logs), ...Object.keys(notes ?? {})])].filter((d) => logs[d]?.includes(id) || notes?.[d]?.[id])
  edit(
    {
      habits: habits.filter((h) => h.id !== id),
      logs: { ...logs, ...Object.fromEntries(days.map((d) => [d, (logs[d] ?? []).filter((x) => x !== id)])) },
      notes: { ...notes, ...Object.fromEntries(days.map((d) => [d, without(notes?.[d], id)])) },
    },
    { habits: [id], days },
  )
}
