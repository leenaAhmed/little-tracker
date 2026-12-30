import { addDays, addMonths, daysBetween, weekStart } from '../domain/dates'
import { starterHabits } from '../domain/habits'
import type { Group } from '../domain/groups'
import type { AppData, Day, GroupId } from '../domain/types'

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
  const notes = { [addDays(today, -1)]: { 'quran-memorize': 'Al-Mulk, ayah 1 to 10', spanish: 'Lesson 12' } }
  return { version: 1, habits, logs, notes }
}


/** A sample group for ?demo. */
export function demoGroups(today: Day): Group[] {
  const week = weekStart(today)
  const habit = (id: string, name: string, icon: string, category: GroupId, period: 'day' | 'week', target: number) => ({
    id, key: id, name, icon, category, period, target, minutes: null, mine: id,
  })
  const habits = [
    habit('quran-read', 'Read Quran', 'book', 'quran', 'day', 1),
    habit('english', 'Practice English', 'chat', 'learning', 'week', 4),
    habit('gym', 'Gym', 'dumbbell', 'care', 'week', 3),
  ]
  const members = [{ id: 'me', name: 'Me' }, { id: 'sara', name: 'Sara' }, { id: 'nour', name: 'Nour' }, { id: 'omar', name: 'Omar' }]
  const pattern: Record<string, string[]> = { me: ['1111111', '1010100', '1010000'], sara: ['1111111', '1101100', '1011000'], nour: ['1101100', '1000100', '0010000'], omar: ['1011000', '0100000', '1000000'] }
  const done = members.flatMap((m) =>
    habits.flatMap((h, i) =>
      Array.from({ length: 14 }, (_, d) => ({ member: m.id, habit: h.id, day: addDays(week, d - 7), on: pattern[m.id][i][d % 7] === '1' }))
        .filter((d) => d.on && d.day <= today)
        .map(({ member, habit, day }) => ({ member, habit, day })),
    ),
  )
  return [{ id: 'demo', name: 'Sisters & friends', code: 'SAMPLE22', owner: 'me', members, habits, done }]
}
