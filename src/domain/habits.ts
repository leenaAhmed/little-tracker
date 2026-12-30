import { addDays } from './dates.ts'
import { inCategory } from './categories.ts'
import type { CategoryId, Day, Habit, Span } from './types.ts'

export type Goal = Pick<Span, 'period' | 'target' | 'minutes'>

export const isPaused = (h: Habit) => !!h.spans[h.spans.length - 1]?.to
export const currentGoal = (h: Habit): Goal => h.spans[h.spans.length - 1]

const sameGoal = (a: Goal, b: Goal) => a.period === b.period && a.target === b.target && a.minutes === b.minutes

/** Ends the open span the day before `today`; a span that began today just disappears. */
const closeSpans = (spans: Span[], today: Day): Span[] =>
  spans.flatMap((s) => (s.to ? [s] : s.from >= today ? [] : [{ ...s, to: addDays(today, -1) }]))

/** Opens a span today, or reopens the last one if it is the same goal and ended yesterday. */
const openSpan = (spans: Span[], { period, target, minutes }: Goal, today: Day): Span[] => {
  const last = spans[spans.length - 1]
  if (last && last.to === addDays(today, -1) && sameGoal(last, { period, target, minutes })) {
    return [...spans.slice(0, -1), { period, target, minutes, from: last.from }]
  }
  return [...spans, { period, target, minutes, from: today }]
}

export function changeGoal(h: Habit, goal: Goal, today: Day): Habit {
  if (sameGoal(currentGoal(h), goal)) return h
  return { ...h, spans: openSpan(closeSpans(h.spans, today), goal, today) }
}

export function pause(h: Habit, today: Day): Habit {
  const spans = closeSpans(h.spans, today)
  // Started today: keep today as its only day so the goal isn't lost.
  return { ...h, spans: spans.length ? spans : [{ ...currentGoal(h), from: today, to: today }] }
}

export function resume(h: Habit, today: Day): Habit {
  return { ...h, spans: openSpan(h.spans.filter((s) => s.to! < today), currentGoal(h), today) }
}

const starter: [string, string, string, CategoryId, Goal][] = [
  ['quran-read', 'Read Quran', 'book', 'faith', { period: 'day', target: 1 }],
  ['quran-memorize', 'Memorize Quran', 'moon', 'faith', { period: 'day', target: 1, minutes: 30 }],
  ['spanish', 'Study Spanish', 'languages', 'learning', { period: 'day', target: 1, minutes: 15 }],
  ['skin', 'Skin routine', 'flower', 'care', { period: 'day', target: 1 }],
  ['english', 'Practice English', 'chat', 'learning', { period: 'week', target: 4, minutes: 30 }],
  ['career', 'Career path study', 'target', 'learning', { period: 'week', target: 4 }],
  ['gym', 'Gym', 'dumbbell', 'health', { period: 'week', target: 3 }],
  ['hair', 'Hair routine', 'scissors', 'care', { period: 'week', target: 2 }],
  ['outing', 'Go out', 'coffee', 'people', { period: 'month', target: 1 }],
  ['mama', 'Out with Mama', 'heart', 'people', { period: 'month', target: 2 }],
]

const more: typeof starter = [
  ['read', 'Read a book', 'book', 'learning', { period: 'day', target: 1, minutes: 15 }],
  ['water', 'Drink enough water', 'water', 'health', { period: 'day', target: 1 }],
  ['walk', 'Go for a walk', 'walk', 'health', { period: 'week', target: 3, minutes: 30 }],
  ['family', 'Call family', 'phone', 'people', { period: 'week', target: 1 }],
]

const build = (list: typeof starter, from: Day): Habit[] =>
  list.map(([id, name, icon, category, goal]) => ({ id, name, icon, ...inCategory(category), spans: [{ ...goal, from }] }))

/** Suggestions for someone setting up. Nobody gets these unless they pick them. */
export const habitIdeas = (from: Day) => build([...starter, ...more], from)

/** The set behind the sample data. */
export const starterHabits = (from: Day) => build(starter, from)
