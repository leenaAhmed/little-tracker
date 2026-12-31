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
  pray: ['Pray on time', 'الصلاة'],
  language: ['Learn a language', 'مذاكرة اللغة'],
  sleep: ['Sleep early', 'النوم بدري'],
  tidy: ['Tidy up', 'الترتيب'],
}
export const label = (h: Habit) => (ARABIC[h.id]?.[0] === h.name ? ARABIC[h.id][1] : h.name)

const minutesText = (n?: number) => (n ? `${n} ${n >= 3 && n <= 10 ? 'دقايق' : 'دقيقة'} بس` : 'خطوة صغيرة بس')

/** Who the messages talk to: Egyptian Arabic differs for a woman and a man. */
export type Voice = 'f' | 'm'
/** Picks the wording for the reader. */
type Say = (woman: string, man: string) => string
const SAY: Record<Voice, Say> = { f: (woman) => woman, m: (_, man) => man }

type Template = (name: string, time: string, g: Say) => Message

const LEARNING: Template[] = [
  (n, t, g) => ({ title: `${g('هتفضلي تسكرولي', 'هتفضل تسكرول')} كده كتير؟ 👀`, body: `${n} لسه ${g('مستنيكي', 'مستنيك')}. ${t}، والموبايل مش هيطير.` }),
  (n, t, g) => ({ title: 'آخر ريل، صح؟ 🙄', body: `${g('قلتي', 'قلت')} كده من نص ساعة. يلا، ${n}: ${t}.` }),
  (n, t, g) => ({ title: `${g('اقفلي', 'اقفل')} الموبايل ${g('وقومي', 'وقوم')} 📵`, body: `${n}، ${t}. وبعدها ${g('اسكرولي', 'اسكرول')} براحتك.` }),
  (n, t, g) => ({ title: `${g('بصي', 'بص')}، من غير زعل 🤨`, body: `الريلز مش هتذاكر مكانك. ${n}، ${t}.` }),
  (n, t, g) => ({ title: `مش ${g('هتذاكري', 'هتذاكر')} شوية بقى؟ 📚`, body: `${n} بيسأل ${g('عليكي', 'عليك')}. ${t} ${g('وتخلصي', 'وتخلص')}.` }),
]

// Quran and the rest of faith: warm, never sarcastic.
const QURAN: Template[] = [
  (n, t, g) => ({ title: `${g('سيبي', 'سيب')} الموبايل شوية 🌙`, body: `${n} النهارده لسه. ${t}، وهتفرق في يومك.` }),
  (n, _, g) => ({ title: `وقت هادي ${g('ليكي', 'ليك')} 🤍`, body: `${g('اقفلي', 'اقفل')} السكرول ${g('وافتحي', 'وافتح')} المصحف. ${n} ${g('مستنيكي', 'مستنيك')}.` }),
  (n, t) => ({ title: 'ولو صفحة واحدة 📖', body: `${n}: ${t}. القليل الدايم أحسن.` }),
]

const BY_CATEGORY: Record<CategoryId, Template[]> = {
  learning: LEARNING,
  faith: [
    (n, _, g) => ({ title: `${g('سيبي', 'سيب')} الموبايل شوية 🌙`, body: `${n} لسه النهارده. هتفرق في يومك.` }),
    (n, _, g) => ({ title: `دقايق ${g('ليكي', 'ليك')} ولربنا 🤍`, body: `${g('اقفلي', 'اقفل')} السكرول. ${n} دلوقتي.` }),
  ],
  health: [
    (n, t, g) => ({ title: `جسمك بيسأل ${g('عليكي', 'عليك')} 💚`, body: `${n} لسه. ${t}، والموبايل يستنى.` }),
    (n, _, g) => ({ title: `${g('قومي', 'قوم')} من على الكنبة 🛋️`, body: `${n} ${g('مستنيكي', 'مستنيك')}. ${g('هتحسي', 'هتحس')} بالفرق.` }),
  ],
  life: [
    (n, t, g) => ({ title: `${g('خلصيها', 'خلصها')} ${g('وارتاحي', 'وارتاح')} منها ✅`, body: `${n}: ${t}. وبعدها ${g('اسكرولي', 'اسكرول')} براحتك.` }),
    (n, _, g) => ({ title: 'مش هتخلص لوحدها 🙃', body: `${n} لسه ${g('مستنيكي', 'مستنيك')}. يلا بينا.` }),
  ],
  care: [
    (n, t, g) => ({ title: `${g('قومي', 'قوم')} ${g('دلعي', 'دلع')} نفسك ${g('💆‍♀️', '💆‍♂️')}`, body: `${n} لسه. ${t}، والموبايل يستنى.` }),
    (n, _, g) => ({ title: `الكنبة مش هتزعل لو ${g('قمتي', 'قمت')} 🛋️`, body: `${n} ${g('مستنيكي', 'مستنيك')}. يلا بينا.` }),
    (n, _, g) => ({ title: `${g('إنتي', 'إنت')} أهم من التايم لاين ✨`, body: `${g('اقفلي', 'اقفل')} الموبايل. ${n} دلوقتي.` }),
  ],
  people: [
    (n, _, g) => ({ title: `الشهر بيجري ${g('🏃‍♀️', '🏃‍♂️')}`, body: `${n} لسه ماحصلتش. ${g('كلميهم', 'كلمهم')} ${g('وحددي', 'وحدد')} يوم دلوقتي.` }),
    (n, _, g) => ({ title: `${g('اخرجي', 'اخرج')} من الشاشة شوية ☕`, body: `${n} لسه على الليستة. ${g('اختاري', 'اختار')} يوم.` }),
  ],
}

const BY_HABIT: Record<string, Template[]> = {
  gym: [
    (_n, _t, g) => ({ title: 'الجيم مش هييجي لحد عندك 💪', body: `${g('البسي', 'البس')} ${g('وانزلي', 'وانزل')}. أصعب حتة هي باب البيت.` }),
    () => ({ title: 'صوابعك اتمرنت كفاية 😏', body: 'السكرول مش كارديو. يلا على الجيم.' }),
    (_n, _t, g) => ({ title: `${g('قومي', 'قوم')} قبل ما ${g('تقنعي', 'تقنع')} نفسك بلأ 👟`, body: 'الجزمة، الإزازة، الباب. يلا.' }),
  ],
}

/** Takes turns through a list. */
export const pick = <T>(list: T[], turn: number) => list[turn % list.length]

export const habitMessage = (h: Habit, minutes: number | undefined, turn: number, voice: Voice): Message =>
  pick(BY_HABIT[h.id] ?? (isQuran(h) ? QURAN : BY_CATEGORY[categoryOf(h)]), turn)(label(h), minutesText(minutes), SAY[voice])

export const stepsText = (n: number) => (n === 1 ? 'خطوة واحدة' : n === 2 ? 'خطوتين' : n <= 10 ? `${n} خطوات` : `${n} خطوة`)

const NIGHT = [
  (n: number, g: Say) => `فاضلك ${stepsText(n)} ${g('وتقفلي', 'وتقفل')} اليوم 🌙`,
  (n: number, g: Say) => `${g('متناميش', 'متنامش')} عليهم، فاضلك ${stepsText(n)} 😴`,
  (n: number, g: Say) => `${g('سيبي', 'سيب')} الموبايل، لسه ${stepsText(n)} 📵`,
  (n: number) => `اليوم لسه ماخلصش، فاضلك ${stepsText(n)} 💛`,
]

export const nightMessage = (left: Habit[], turn: number, voice: Voice): Message => {
  const g = SAY[voice]
  const names = left.slice(0, 3).map(label).join('، ')
  const more = left.length > 3 ? ` و${left.length - 3} كمان` : ''
  return { title: pick(NIGHT, turn)(left.length, g), body: `${names}${more}. ${g('قومي', 'قوم')} ${g('خلصيهم', 'خلصهم')} وبعدين ${g('نامي', 'نام')} ${g('مرتاحة', 'مرتاح')}.` }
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

export const testMessage = (voice: Voice): Message => {
  const g = SAY[voice]
  return {
    title: `أيوه، أنا اللي هزن ${g('عليكي', 'عليك')} 😌`,
    body: `الإشعارات شغالة. ${g('اقفلي', 'اقفل')} الموبايل بقى ${g('وقومي', 'وقوم')} ${g('اعملي', 'اعمل')} حاجة.`,
  }
}
