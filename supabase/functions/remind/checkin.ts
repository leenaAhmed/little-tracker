import { needsToday, spanAt } from '../../../src/domain/progress.ts'
import type { AppData, Day } from '../../../src/domain/types.ts'
import type { Message } from './messages.ts'

/** What the others in one of my groups did today, on the habits we share. */
export interface GroupNews {
  name: string
  steps: number
}

// Worded for anyone: no "ناوي/ناوية", as we don't know who is reading.
// Nor do they claim that nothing is done yet: a few steps may be.
const ALONE: Message[] = [
  { title: 'نسيتنا ولا إيه؟ 👀', body: 'أهدافك لسه هنا ومستنية. دقيقة واحدة نشوف وصلت لفين.' },
  { title: 'وصلت لفين النهارده؟ 🌱', body: 'بصة سريعة على أهدافك، وخطوة صغيرة تكفي.' },
  { title: 'مفيش نية نبص على الأهداف؟ 🤨', body: 'هي بصة واحدة، مش هتاخد وقت أكتر من ريل.' },
  { title: 'أهدافك بتسلم عليك 👋', body: 'وبتقول: فين الناس؟ لسه في حاجات مستنية.' },
  { title: 'اليوم لسه مخلصش ☀️', body: 'خطوة واحدة دلوقتي تفرق في آخر الشهر.' },
  { title: 'كان في كلام حلو عن أهداف كده 😌', body: 'لسه في وقت. يلا نشوف وصلنا لفين.' },
  { title: 'سؤال بريء كده 🙃', body: 'الموبايل اتفتح كام مرة النهارده؟ وأهدافك كام؟' },
]
const OTHERS_MOVED: ((g: GroupNews) => Message)[] = [
  (g) => ({ title: `في حركة في "${g.name}" 👀`, body: `اتعمل ${stepsText(g.steps)} النهارده. يلا نلحقهم.` }),
  (g) => ({ title: `"${g.name}" وصلوا لفين؟ 🏃`, body: `${stepsText(g.steps)} لحد دلوقتي. نشوف إحنا فين منهم؟` }),
]
const NOBODY_YET: ((g: GroupNews) => Message)[] = [
  (g) => ({ title: `"${g.name}" هادي النهارده 🤫`, body: 'الباقيين لسه مبدأوش. فرصة نسبقهم.' }),
  (g) => ({ title: `مين هيسبق في "${g.name}"؟ 🥇`, body: 'الباقيين لسه مبدأوش. خطوة كمان وتبقى الصدارة ليك.' }),
]
const stepsText = (n: number) => (n === 1 ? 'خطوة واحدة' : n === 2 ? 'خطوتين' : n <= 10 ? `${n} خطوات` : `${n} خطوة`)

const pick = <T>(list: T[], turn: number) => list[turn % list.length]

/** Group news every other day, when there is a group. */
export const checkinMessage = (turn: number, news?: GroupNews): Message => {
  if (!news || turn % 2) return pick(ALONE, turn)
  return pick(news.steps ? OTHERS_MOVED : NOBODY_YET, turn / 2)(news)
}

const FROM = 11 * 60
const TO = 16 * 60
/** Never this close to another reminder. */
const APART = 60

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** Today's surprise time as minutes of the day: different for each person and day, but the same all day. */
export function checkinAt(userId: string, today: Day): number {
  let hash = 2166136261
  for (const c of userId + today) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0
  return FROM + ((hash ^ (hash >>> 13)) >>> 0) % (TO - FROM)
}

/** Only while something is left today. One early step, even just after midnight, doesn't silence it. */
export function checkinDue(
  { habits, logs }: Pick<AppData, 'habits' | 'logs'>,
  settings: { checkin?: boolean; nudge_at: string | null; night_at: string | null },
  userId: string,
  today: Day,
  now: string,
): boolean {
  if (!settings.checkin || !needsToday(habits, logs, today).length) return false
  const active = habits.filter((h) => spanAt(h, today))
  const at = checkinAt(userId, today)
  const late = toMinutes(now) - at
  if (late < 0 || late >= 30) return false
  const others = [settings.nudge_at, settings.night_at, ...active.map((h) => h.remindAt)]
  return !others.some((t) => t && Math.abs(toMinutes(t) - at) < APART)
}
