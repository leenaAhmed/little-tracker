import { addDays, addMonths, daysBetween } from '../domain/dates'
import { starterHabits } from '../domain/habits'
import type { AppData, Day } from '../domain/types'
import type { Store } from './store'

const CHANCE: Record<string, number> = {
  'quran-read': 0.88, 'quran-memorize': 0.62, spanish: 0.5, skin: 0.8, english: 0.5,
  career: 0.48, gym: 0.36, hair: 0.27, outing: 0.045, mama: 0.06,
}

/** Six months of made-up history, for looking around at ?demo. Never saved. */
export function demoData(today: Day): AppData {
  const from = addMonths(today, -5)
  const length = daysBetween(from, today)
  const habits = starterHabits(from)
  const logs: AppData['logs'] = {}
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < length; i++) {
    const growth = 0.75 + (0.4 * i) / length
    logs[addDays(from, i)] = habits.filter((h) => random() < CHANCE[h.id] * growth).map((h) => h.id)
  }
  logs[today] = ['quran-read', 'skin']
  return { version: 1, habits, logs }
}

export const demoStore = (today: Day): Store => ({ load: () => demoData(today), save: () => {} })
