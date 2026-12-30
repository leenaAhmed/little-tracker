import type { CategoryId, GroupId, Habit } from './types.ts'

/** In the order the screens show them. */
export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: 'faith', name: 'Faith' },
  { id: 'learning', name: 'Learning' },
  { id: 'health', name: 'Health' },
  { id: 'care', name: 'Self-care' },
  { id: 'people', name: 'People' },
  { id: 'life', name: 'Life' },
]

/** The first version had four groups. Phones that haven't updated yet need one, so each category is also saved as the nearest. */
const NEAREST: Record<CategoryId, GroupId> = { faith: 'quran', learning: 'learning', health: 'care', care: 'care', people: 'out', life: 'care' }
const RENAMED: Record<GroupId, CategoryId> = { quran: 'faith', learning: 'learning', care: 'care', out: 'people' }
/** Ideas that were under Self-care before there was Health. */
const HEALTH = ['gym', 'water', 'walk']

export const inCategory = (category: CategoryId): Pick<Habit, 'category' | 'group'> => ({ category, group: NEAREST[category] })

export const categoryOf = ({ id, group, category }: Pick<Habit, 'id' | 'group' | 'category'>): CategoryId =>
  category ?? (group === 'care' && HEALTH.includes(id) ? 'health' : RENAMED[group])

/** The category of a habit shared with a group, which may have been shared before there were six. */
export const sharedCategory = ({ key, category }: { key: string; category: GroupId | CategoryId }): CategoryId =>
  category in RENAMED ? categoryOf({ id: key, group: category as GroupId }) : (category as CategoryId)

/** Reading or memorising Quran, as opposed to praying, for example. */
export const isQuran = (h: Habit) => /qur.?an|قر[آا]ن/i.test(`${h.id} ${h.name}`)
