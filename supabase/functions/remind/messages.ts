import { categoryOf, isQuran } from '../../../src/domain/categories.ts'
import type { CategoryId, Habit } from '../../../src/domain/types.ts'

export interface Message {
  title: string
  body: string
}

/** Starter habits have English names; the messages are in Egyptian Arabic. A renamed habit keeps its own name. */
const ARABIC: Record<string, [english: string, arabic: string]> = {
  'quran-read': ['Read Quran', 'قراية القرآن'],
  'quran-memorize': ['Memorize Quran', 'حفظ القرآن'],
  spanish: ['Study Spanish', 'الأسباني'],
  skin: ['Skin routine', 'روتين البشرة'],
  english: ['Practice English', 'الإنجليش'],
  career: ['Career path study', 'مذاكرة الكارير'],
  gym: ['Gym', 'الجيم'],
  hair: ['Hair routine', 'روتين الشعر'],
  outing: ['Go out', 'الخروجة'],
  mama: ['Out with Mama', 'خروجة ماما'],
  read: ['Read a book', 'القراية'],
  water: ['Drink enough water', 'شرب المية'],
  walk: ['Go for a walk', 'المشي'],
  family: ['Call family', 'مكالمة العيلة'],
}
export const label = (h: Habit) => (ARABIC[h.id]?.[0] === h.name ? ARABIC[h.id][1] : h.name)

const minutesText = (n?: number) => (n ? `${n} ${n >= 3 && n <= 10 ? 'دقايق' : 'دقيقة'} بس` : 'خطوة صغيرة بس')

type Template = (name: string, time: string) => Message

const LEARNING: Template[] = [
  (n, t) => ({ title: 'هتفضلي تسكرولي كده كتير؟ 👀', body: `${n} لسه مستنيكي. ${t}، والموبايل مش هيطير.` }),
  (n, t) => ({ title: 'آخر ريل، صح؟ 🙄', body: `قلتي كده من نص ساعة. يلا، ${n}: ${t}.` }),
  (n, t) => ({ title: 'اقفلي الموبايل وقومي 📵', body: `${n}، ${t}. وبعدها اسكرولي براحتك.` }),
  (n, t) => ({ title: 'بصي، من غير زعل 🤨', body: `الريلز مش هتذاكر مكانك. ${n}، ${t}.` }),
  (n, t) => ({ title: 'مش هتذاكري شوية بقى؟ 📚', body: `${n} بيسأل عليكي. ${t} وتخلصي.` }),
]

// Quran and the rest of faith: warm, never sarcastic.
const QURAN: Template[] = [
  (n, t) => ({ title: 'سيبي الموبايل شوية 🌙', body: `${n} النهارده لسه. ${t}، وهتفرق في يومك.` }),
  (n) => ({ title: 'وقت هادي ليكي 🤍', body: `اقفلي السكرول وافتحي المصحف. ${n} مستنيكي.` }),
  (n, t) => ({ title: 'ولو صفحة واحدة 📖', body: `${n}: ${t}. القليل الدايم أحسن.` }),
]

const BY_CATEGORY: Record<CategoryId, Template[]> = {
  learning: LEARNING,
  faith: [
    (n) => ({ title: 'سيبي الموبايل شوية 🌙', body: `${n} لسه النهارده. هتفرق في يومك.` }),
    (n) => ({ title: 'دقايق ليكي ولربنا 🤍', body: `اقفلي السكرول. ${n} دلوقتي.` }),
  ],
  health: [
    (n, t) => ({ title: 'جسمك بيسأل عليكي 💚', body: `${n} لسه. ${t}، والموبايل يستنى.` }),
    (n) => ({ title: 'قومي من على الكنبة 🛋️', body: `${n} مستنيكي. هتحسي بالفرق.` }),
  ],
  life: [
    (n, t) => ({ title: 'خلصيها وارتاحي منها ✅', body: `${n}: ${t}. وبعدها اسكرولي براحتك.` }),
    (n) => ({ title: 'مش هتخلص لوحدها 🙃', body: `${n} لسه مستنيكي. يلا بينا.` }),
  ],
  care: [
    (n, t) => ({ title: 'قومي دلعي نفسك 💆‍♀️', body: `${n} لسه. ${t}، والموبايل يستنى.` }),
    (n) => ({ title: 'الكنبة مش هتزعل لو قمتي 🛋️', body: `${n} مستنيكي. يلا بينا.` }),
    (n) => ({ title: 'إنتي أهم من التايم لاين ✨', body: `اقفلي الموبايل. ${n} دلوقتي.` }),
  ],
  people: [
    (n) => ({ title: 'الشهر بيجري 🏃‍♀️', body: `${n} لسه ماحصلتش. كلميهم وحددي يوم دلوقتي.` }),
    (n) => ({ title: 'اخرجي من الشاشة شوية ☕', body: `${n} لسه على الليستة. اختاري يوم.` }),
  ],
}

const BY_HABIT: Record<string, Template[]> = {
  gym: [
    () => ({ title: 'الجيم مش هييجي لحد عندك 💪', body: 'البسي وانزلي. أصعب حتة هي باب البيت.' }),
    () => ({ title: 'صوابعك اتمرنت كفاية 😏', body: 'السكرول مش كارديو. يلا على الجيم.' }),
    () => ({ title: 'قومي قبل ما تقنعي نفسك بلأ 👟', body: 'الجزمة، الإزازة، الباب. يلا.' }),
  ],
}

const pick = <T>(list: T[], turn: number) => list[turn % list.length]

export const habitMessage = (h: Habit, minutes: number | undefined, turn: number): Message =>
  pick(BY_HABIT[h.id] ?? (isQuran(h) ? QURAN : BY_CATEGORY[categoryOf(h)]), turn)(label(h), minutesText(minutes))

const steps = (n: number) => (n === 1 ? 'خطوة واحدة' : n === 2 ? 'خطوتين' : n <= 10 ? `${n} خطوات` : `${n} خطوة`)

const NIGHT = [
  (n: number) => `فاضلك ${steps(n)} وتقفلي اليوم 🌙`,
  (n: number) => `متناميش عليهم، فاضلك ${steps(n)} 😴`,
  (n: number) => `سيبي الموبايل، لسه ${steps(n)} 📵`,
  (n: number) => `اليوم لسه ماخلصش، فاضلك ${steps(n)} 💛`,
]

export const nightMessage = (left: Habit[], turn: number): Message => {
  const names = left.slice(0, 3).map(label).join('، ')
  const more = left.length > 3 ? ` و${left.length - 3} كمان` : ''
  return { title: pick(NIGHT, turn)(left.length), body: `${names}${more}. قومي خلصيهم وبعدين نامي مرتاحة.` }
}

/** From one group member to another. Worded for anyone, as we don't know who is reading. */
const NUDGES: ((from: string, group: string) => Message)[] = [
  (from, group) => ({ title: `${from}: يلا بقى 👀`, body: `"${group}" مستنيين خطواتك النهارده. الموبايل يستنى شوية.` }),
  (from, group) => ({ title: `زقة من ${from} 😏`, body: `السكرول مش بيتحسب في "${group}". يلا بينا.` }),
  (from, group) => ({ title: `${from} في السباق، وإنت؟ 🏃`, body: `لسه في وقت تلحق "${group}". خطوة واحدة بس.` }),
]
export const nudgeMessage = (from: string, group: string, turn: number) => pick(NUDGES, turn)(from, group)
export const cheerMessage = (from: string, group: string): Message => ({
  title: `تصقيفة من ${from} 👏`,
  body: `خلصت خطوات "${group}" النهارده. عاش!`,
})

export const testMessage: Message = {
  title: 'أيوه، أنا اللي هزن عليكي 😌',
  body: 'الإشعارات شغالة. اقفلي الموبايل بقى وقومي اعملي حاجة.',
}
