import type { CategoryId, Period } from './types.ts'

/*
 * The words spoken.ts understands, in Egyptian Arabic and English. All are compared after plain(),
 * so write them the way it does: ا for أ and إ, ه for ة, ي for ى, ت for ث.
 */

/** One spelling for letters people write differently, so the rules need only one form. */
export const plain = (s: string) =>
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
export const numberOf = (text: string) => (/^\d+$/.test(text) ? Number(text) : NUMBERS.find(([words]) => new RegExp(`^(?:${words})$`).test(text))![1])

const PER_AR = '(?:في|ف|كل) (?:ال)?|بال'
const DAY_NAMES = '(?:يوم )?(?:ال)?(?:سبت|حد|خميس|جمعه)|يوم (?:ال)(?:اتنين|تلات|اربع)|(?:satur|sun|mon|tues|wednes|thurs|fri)day'

export type Found = { period?: Period; count?: number; minutes?: number }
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
export const GOAL_RULES = RULES.map(([source, read]) => ({ at: new RegExp(`^(?:${source})(?= |$)`), read }))

/** What a name is about; the first match wins. */
export const KINDS: [RegExp, CategoryId, string][] = [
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
export const FILLER = /^(?:متلا|يعني|كمان|برضه|برضو|تقريبا|حوالي|بقي|please|also)$/
/** "I want": says that a habit is coming, and is never part of its name. */
const WANT = 'عاي?زه?|عايزين|عاوزه?|عاوزين|نفسي|محتاجه?|محتاجين|حابه?|حابب|حابين|لازم|ناوي|ناويه|اريد|ابغي|اود|ياريت'
/** The words around it, dropped from the start of a name. */
export const WISH = new RegExp(
  `^(?:(?:${WANT}|انا|احنا|كنت|بعدين|اني|ان|و|and|then|i|i'm|i'd|i'll|we|want|wanna|need|gonna|to)(?= |$)|(?:(?:would |'d )?(?:like|love)|have|going) to(?= |$)|would(?= like| love))`,
)
export const STARTS_ANOTHER = new RegExp(`^(?:و?(?:${WANT}|بعدين)(?= |$)|then(?= |$)|i(?:'d| would|'m)? (?:also )?(?:want|wanna|need|like|love|going|gonna|have to)(?= |$))`)
/** Words that start with و themselves: the letter isn't "and". */
export const OWN_W = /^(?:ورد|وقت|واجب|واجبات|وضوء|ورق|وصف|وصفات|وزن|وجبه|وجبات|والدي|والدتي)$/
export const LOOSE_END = /^(?:و|في|ف|ل|لمده|and|for|of)$/
