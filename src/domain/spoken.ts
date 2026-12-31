import { inCategory } from './categories.ts'
import { MAX_TARGET } from './habits.ts'
import { FILLER, GOAL_RULES, KINDS, LOOSE_END, numberOf, OWN_W, plain, STARTS_ANOTHER, WISH, type Found } from './spokenWords.ts'
import type { CategoryId, Day, Habit, Period } from './types.ts'

/**
 * Turns a sentence, spoken or typed, into habits: "قرآن كل يوم نص ساعة والجيم 3 مرات في الأسبوع".
 * Plain rules on the device, for Egyptian Arabic and English. Nothing is sent anywhere,
 * and the person sees the result before it is added.
 */
export interface Spoken {
  name: string
  period: Period
  target: number
  minutes?: number
  category: CategoryId
  icon: string
}

interface Part extends Found {
  words: string[]
  /** How many words came before the first "how often" or "how long". */
  before?: number
}

export function readSpoken(text: string): Spoken[] {
  const out: Spoken[] = []
  const western = text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
  for (const line of western.split(/[\n،,؛;.!؟?]+/)) for (const part of split(line)) {
    const habit = finish(part)
    if (habit) out.push(habit)
  }
  return out
}

/** "وقرآن": starts with "and", written as part of the word. */
const startsWithAnd = (form: string) => /^و./.test(form) && !OWN_W.test(form)

/** Reads "how often" or "how long" at the start of `rest`, and how many words it took. */
function readGoal(rest: string): { found: Found; length: number } | null {
  const [first] = rest.split(' ')
  // "وكل يوم" and "و 3 مرات" are read without their "and".
  const bare = first === 'و' || startsWithAnd(first) ? rest.replace(/^و ?/, '') : rest
  for (const { at, read } of GOAL_RULES) {
    const whole = rest.match(at)
    const match = whole ?? bare.match(at)
    if (!match) continue
    const number = match.slice(1).find(Boolean)
    const and = whole ? '' : rest.slice(0, rest.length - bare.length)
    return { found: read(number ? numberOf(number) : 0), length: (and + match[0]).trim().split(' ').length }
  }
  return null
}

/** One part for each habit in the line. */
function split(line: string): Part[] {
  const words = line.split(/\s+/).filter(Boolean)
  const forms = words.map(plain)
  const parts: Part[] = []
  let part: Part = { words: [] }
  const next = (carried: string[] = []) => {
    parts.push(part)
    part = { words: carried }
  }

  for (let i = 0; i < words.length; ) {
    if (FILLER.test(forms[i])) { i++; continue }
    const rest = forms.slice(i).join(' ')
    const goal = readGoal(rest)
    if (goal) {
      const { found, length } = goal
      const repeated = (found.period && part.period) || (found.count && part.count) || (found.minutes && part.minutes)
      if (repeated && part.words.length) {
        // "قرآن كل يوم جيم مرتين": the words after the first goal belong to the second.
        const before = part.before ?? 0
        next(before ? part.words.splice(before) : [])
      }
      part.before ??= part.words.length
      Object.assign(part, found)
      i += length
      continue
    }

    const hasGoal = part.before !== undefined
    const and = startsWithAnd(forms[i]) || /^(?:و|and)$/.test(forms[i])
    if (part.words.length && (STARTS_ANOTHER.test(rest) || (hasGoal && and))) next()
    part.words.push(words[i])
    i++
  }
  parts.push(part)
  return parts
}

/** Cleans up the name and fills in what wasn't said. Null when no name is left. */
function finish({ words, period, count, minutes }: Part): Spoken | null {
  const left = [...words]
  // "وعايزة أقرأ" → "أقرأ"
  for (;;) {
    const form = left.map(plain).join(' ')
    const match = form.match(WISH)
    if (match) left.splice(0, match[0].split(' ').length)
    else if (left.length && startsWithAnd(plain(left[0]))) left[0] = left[0].slice(1)
    else break
  }
  while (left.length && LOOSE_END.test(plain(left[left.length - 1]))) left.pop()
  const said = left.join(' ').slice(0, 60).trim()
  if (!said) return null

  // Someone who says "3 times" without a period most likely means a week.
  const every: Period = period ?? (count ? 'week' : 'day')
  const [, category, icon] = KINDS.find(([about]) => about.test(plain(said))) ?? [null, 'life' as const, 'sprout']
  return {
    name: said[0].toUpperCase() + said.slice(1),
    period: every,
    target: Math.min(Math.max(count ?? 1, 1), MAX_TARGET[every]),
    minutes: minutes ? Math.min(minutes, 240) : undefined,
    category,
    icon,
  }
}

export const spokenHabits = (text: string, from: Day): Habit[] =>
  readSpoken(text).map(({ name, icon, category, ...goal }, i) => ({ id: `spoken-${i}`, name, icon, ...inCategory(category), spans: [{ ...goal, from }] }))
