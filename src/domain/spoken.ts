import { inCategory } from './categories.ts'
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

/** One spelling for letters people write differently, so the rules need only one form. */
const plain = (s: string) =>
  s.toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ث/g, 'ت').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/’/g, "'")

const NUMBERS: [string, number][] = [
  ['خمسه واربعين|forty[ -]five', 45], ['خمسه وعشرين|twenty[ -]five', 25], ['خمسه وتلاتين|thirty[ -]five', 35],
  ['خمستاشر|خمسه عشر|fifteen', 15], ['عشرين|twenty', 20], ['تلاتين|thirty', 30], ['اربعين|forty', 40], ['خمسين|fifty', 50], ['ستين|sixty', 60],
  ['واحده?|one', 1], ['اتنين|two', 2], ['تلاته?|تلات|three', 3], ['اربعه?|four', 4], ['خمسه?|خمس|five', 5], ['سته?|six', 6],
  ['سبعه?|seven', 7], ['تمني?ه?|تماني?ه?|eight', 8], ['تسعه?|nine', 9], ['عشره?|ten', 10],
]
const N = `(\\d+|${NUMBERS.map(([words]) => words).join('|')})`
const numberOf = (text: string) => (/^\d+$/.test(text) ? Number(text) : NUMBERS.find(([words]) => new RegExp(`^(?:${words})$`).test(text))![1])

const PER_AR = '(?:في|ف|كل) (?:ال)?|بال'
const DAY_NAMES = '(?:يوم )?(?:ال)?(?:سبت|حد|خميس|جمعه)|يوم (?:ال)(?:اتنين|تلات|اربع)|(?:satur|sun|mon|tues|wednes|thurs|fri)day'

type Found = { period?: Period; count?: number; minutes?: number }
/** Tried in order at each word; the first match wins, so longer forms come first. */
const RULES: [string, (n: number) => Found][] = [
  // How long
  [`(?:لمده )?(?:ساعه الا ربع)`, () => ({ minutes: 45 })],
  [`(?:لمده )?(?:ساعتين ونصف?)`, () => ({ minutes: 150 })],
  [`(?:لمده )?(?:ساعه ونصف?)|(?:for )?(?:an|one|1) hour and a half`, () => ({ minutes: 90 })],
  [`(?:لمده )?(?:ساعه وربع)`, () => ({ minutes: 75 })],
  [`(?:لمده )?(?:نصف? ساعه)|(?:for )?half an? hour`, () => ({ minutes: 30 })],
  [`(?:لمده )?(?:ربع ساعه)|(?:for )?(?:a )?quarter (?:of an )?hour`, () => ({ minutes: 15 })],
  [`(?:لمده )?(?:تلت ساعه)`, () => ({ minutes: 20 })],
  [`(?:لمده )?(?:ساعتين)`, () => ({ minutes: 120 })],
  [`(?:لمده |for )?${N} ?(?:دقيقه|دقايق|minutes?|mins?)`, (n) => ({ minutes: n })],
  [`(?:لمده |for )?${N} ?(?:ساعات|ساعه|hours?|hrs?)`, (n) => ({ minutes: n * 60 })],
  [`(?:لمده )?ساعه|(?:for )?an hour`, () => ({ minutes: 60 })],
  // How often
  [`(?:كل|every) (?:${DAY_NAMES})`, () => ({ period: 'week', count: 1 })],
  [`يوم (?:ويوم|بعد يوم|اه ويوم لا)|every other day`, () => ({ period: 'week', count: 3 })],
  [`(?:كل يوم|يوميا|كل ليله|كل صباح|every ?day|every (?:night|morning|evening)|each day|daily|(?:مره|once) (?:في اليوم|a day))`, () => ({ period: 'day', count: 1 })],
  [`مرتين|يومين|twice`, () => ({ count: 2 })],
  [`${N} ?(?:مرات|مره|ايام|يوم|times?|days?|x)`, (n) => ({ count: n })],
  [`(?:مره|يوم)(?= (?:في|ف|كل|بال|واحده))(?: واحده)?|once`, () => ({ count: 1 })],
  [`${N}(?= (?:(?:في|ف) الاسبوع|(?:في|ف) الشهر|a week|a month|per))`, (n) => ({ count: n })],
  [`(?:${PER_AR})اسبوع|اسبوعيا|(?:in )?(?:a|per|every|each|the) week|weekly`, () => ({ period: 'week' })],
  [`(?:${PER_AR})شهر|شهريا|(?:in )?(?:a|per|every|each|the) month|monthly`, () => ({ period: 'month' })],
  [`(?:في|ف) اليوم|(?:a|per) day`, () => ({ period: 'day' })],
]
const COMPILED = RULES.map(([source, read]) => ({ at: new RegExp(`^(?:${source})(?= |$)`), read }))

const KINDS: [RegExp, CategoryId, string][] = [
  [/قران|qur.?an|اذكار|ورد/, 'faith', 'moon'],
  [/صلا|اصلي|تسبيح|pray/, 'faith', 'sun'],
  [/اسباني|انجليزي|انجليش|الماني|فرنساوي|لغه|spanish|english|language|german|french/, 'learning', 'languages'],
  [/شعر|hair/, 'care', 'scissors'],
  [/بشر|skin/, 'care', 'flower'],
  [/جيم|رياض|تمرين|تمارين|gym|workout|exercise|yoga/, 'health', 'dumbbell'],
  [/مشي|امشي|اجري|جري|walk|run\b|running/, 'health', 'walk'],
  [/(?:^| )(?:ال)?ميه(?: |$)|مياه|water/, 'health', 'water'],
  [/نوم|انام|sleep/, 'health', 'moon'],
  [/اكلم|اتصل|\bcall\b/, 'people', 'phone'],
  [/ماما|بابا|(?:^| )امي(?: |$)|اهلي|عيله|\bmom\b|mum|mama|family/, 'people', 'heart'],
  [/اخرج|خروج|صحاب|اصحاب|go out|friends/, 'people', 'coffee'],
  [/ارتب|ترتيب|انضف|تنضيف|تنظيف|clean|tidy/, 'life', 'home'],
  [/كتاب|اقرا|قرايه|قراءه|\bread|book/, 'learning', 'book'],
  [/ذاكر|كورس|كارير|study|course|career/, 'learning', 'target'],
]

/** Compared after plain(), so "مثلا" is written with ت. */
const FILLER = /^(?:متلا|يعني|كمان|برضه|برضو|تقريبا|حوالي|بقي|please|also)$/
/** "I want": says that a habit is coming, and is never part of its name. */
const WANT = 'عاي?زه?|عايزين|عاوزه?|عاوزين|نفسي|محتاجه?|محتاجين|حابه?|حابب|حابين|لازم|ناوي|ناويه|اريد|ابغي|اود|ياريت'
/** The words around it, dropped from the start of a name. */
const WISH = new RegExp(
  `^(?:(?:${WANT}|انا|احنا|كنت|بعدين|اني|ان|و|and|then|i|i'm|i'd|i'll|we|want|wanna|need|gonna|to)(?= |$)|(?:(?:would |'d )?(?:like|love)|have|going) to(?= |$)|would(?= like| love))`,
)
const STARTS_ANOTHER = new RegExp(`^(?:و?(?:${WANT}|بعدين)(?= |$)|then(?= |$)|i(?:'d| would|'m)? (?:also )?(?:want|wanna|need|like|love|going|gonna|have to)(?= |$))`)
/** Words that start with و themselves: the letter isn't "and". */
const OWN_W = /^(?:ورد|وقت|واجب|واجبات|وضوء|ورق|وصف|وصفات|وزن|وجبه|وجبات|والدي|والدتي)$/
const LOOSE_END = /^(?:و|في|ف|ل|لمده|and|for|of)$/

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
    const joined = /^و./.test(forms[i]) && !OWN_W.test(forms[i])
    const rest = forms.slice(i).join(' ')
    // "وكل يوم" and "و 3 مرات" are read without their "and".
    const bare = rest.replace(/^و ?/, '')
    let match: RegExpMatchArray | null = null
    let found: Found = {}
    for (const { at, read } of COMPILED) {
      match = rest.match(at) ?? (joined || forms[i] === 'و' ? bare.match(at) : null)
      if (match) {
        const n = match.slice(1).find(Boolean)
        found = read(n ? numberOf(n) : 0)
        break
      }
    }

    if (match) {
      const repeated = (found.period && part.period) || (found.count && part.count) || (found.minutes && part.minutes)
      if (repeated && part.words.length) {
        // "قرآن كل يوم جيم مرتين": the words after the first goal belong to the second.
        const before = part.before ?? 0
        next(before ? part.words.splice(before) : [])
      }
      part.before ??= part.words.length
      Object.assign(part, found)
      const extra = match.input === rest ? 0 : rest.length - bare.length
      i += (rest.slice(0, extra) + match[0]).trim().split(' ').length
      continue
    }

    const hasGoal = part.before !== undefined
    const and = joined || /^(?:و|and)$/.test(forms[i])
    if (part.words.length && (STARTS_ANOTHER.test(rest) || (hasGoal && and))) next()
    part.words.push(words[i])
    i++
  }
  parts.push(part)
  return parts
}

const MAX: Record<Period, number> = { day: 1, week: 7, month: 28 }

function finish({ words, period, count, minutes }: Part): Spoken | null {
  const left = [...words]
  // "وعايزة أقرأ" → "أقرأ"
  for (;;) {
    const form = left.map(plain).join(' ')
    const match = form.match(WISH)
    if (match) left.splice(0, match[0].split(' ').length)
    else if (/^و./.test(form) && !OWN_W.test(plain(left[0]))) left[0] = left[0].slice(1)
    else break
  }
  while (left.length && LOOSE_END.test(plain(left[left.length - 1]))) left.pop()
  const said = left.join(' ').slice(0, 60).trim()
  if (!said) return null

  // Someone who says "3 times" without a period most likely means a week.
  const every: Period = period ?? (count ? 'week' : 'day')
  const [, category, icon] = KINDS.find(([words]) => words.test(plain(said))) ?? [null, 'life' as const, 'sprout']
  return {
    name: said[0].toUpperCase() + said.slice(1),
    period: every,
    target: Math.min(Math.max(count ?? 1, 1), MAX[every]),
    minutes: minutes ? Math.min(minutes, 240) : undefined,
    category,
    icon,
  }
}

export const spokenHabits = (text: string, from: Day): Habit[] =>
  readSpoken(text).map(({ name, icon, category, ...goal }, i) => ({ id: `spoken-${i}`, name, icon, ...inCategory(category), spans: [{ ...goal, from }] }))
