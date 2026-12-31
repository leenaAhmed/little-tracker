import { expect, it } from 'vitest'
import { readSpoken } from './spoken'

const short = (text: string) => readSpoken(text).map((h) => [h.name, `${h.target}/${h.period}`, h.minutes ?? 0].join(' | '))

it.each([
  ['مذاكرة 3 مرات في الأسبوع نص ساعة', ['مذاكرة | 3/week | 30']],
  ['عايزة أقرأ قرآن كل يوم وعايزة أحفظ قرآن كل يوم نص ساعة', ['أقرأ قرآن | 1/day | 0', 'أحفظ قرآن | 1/day | 30']],
  ['عايزة أذاكر أسباني كل يوم ربع ساعة وأنزل الجيم ٣ أيام في الأسبوع وأخرج مع ماما مرتين في الشهر', ['أذاكر أسباني | 1/day | 15', 'أنزل الجيم | 3/week | 0', 'أخرج مع ماما | 2/month | 0']],
  ['روتين شعري مرتين في الأسبوع، روتين بشرتي كل يوم', ['روتين شعري | 2/week | 0', 'روتين بشرتي | 1/day | 0']],
  ['قرآن كل يوم جيم تلات مرات في الاسبوع', ['قرآن | 1/day | 0', 'جيم | 3/week | 0']],
  ['كل يوم قرآن نص ساعة و 3 مرات في الأسبوع جيم', ['قرآن | 1/day | 30', 'جيم | 3/week | 0']],
  ['أخرج مرة في الشهر', ['أخرج | 1/month | 0']],
  ['انجليزي أربع أيام في الأسبوع ساعة ونص', ['انجليزي | 4/week | 90']],
  ['مثلا يعني أقرأ وأكتب كل يوم عشر دقايق', ['أقرأ وأكتب | 1/day | 10']],
  ['سباحة كل جمعة', ['سباحة | 1/week | 0']],
  ['ورد قرآن كل يوم', ['ورد قرآن | 1/day | 0']],
  ['مشي خمسة وأربعين دقيقة مرتين في الأسبوع', ['مشي | 2/week | 45']],
  ['جيم 3 مرات', ['جيم | 3/week | 0']],
  ['أعمل براكتس للإنجليش مثلا 4 أيام في الأسبوع وعايزة أعمل روتين بشرتي كل يوم', ['أعمل براكتس للإنجليش | 4/week | 0', 'أعمل روتين بشرتي | 1/day | 0']],
  ['عايز أصلي في المسجد كل يوم', ['أصلي في المسجد | 1/day | 0']],
  ['انا عايز اقرا قران كل يوم وعايز اروح الجيم مرتين في الاسبوع', ['اقرا قران | 1/day | 0', 'اروح الجيم | 2/week | 0']],
  ['كل يوم عايز قرآن و كنت عايزة رياضة عايزين مشي', ['قرآن | 1/day | 0', 'رياضة | 1/day | 0', 'مشي | 1/day | 0']],
  ['أريد قراءة كتاب', ['قراءة كتاب | 1/day | 0']],
  ['I want gym three times a week I want to read every day', ['Gym | 3/week | 0', 'Read | 1/day | 0']],
  ["read a book and I want to walk and I'd like to sleep early", ['Read a book | 1/day | 0', 'Walk | 1/day | 0', 'Sleep early | 1/day | 0']],
  ['i wanna call mom once a week and i need to tidy my room', ['Call mom | 1/week | 0', 'Tidy my room | 1/day | 0']],
  ['أكلم خالتي', ['أكلم خالتي | 1/day | 0']],
  ['I want to read a book every day for 20 minutes and go to the gym three times a week', ['Read a book | 1/day | 20', 'Go to the gym | 3/week | 0']],
  ['Study Spanish twice a week half an hour', ['Study Spanish | 2/week | 30']],
  ['walk 9 times a week', ['Walk | 7/week | 0']],
  ['Read and write daily', ['Read and write | 1/day | 0']],
])('reads "%s"', (text, expected) => expect(short(text)).toEqual(expected))

it('finds nothing in an empty or goal-only sentence', () => {
  for (const text of ['', '  ', 'كل يوم', 'عايزة', 'انا عايز', 'I want', 'I want to', 'و', '3 مرات في الأسبوع', '،،']) expect(readSpoken(text)).toEqual([])
})

it('guesses a category and icon', () => {
  const kind = (text: string) => readSpoken(text).map((h) => `${h.category} ${h.icon}`)[0]
  expect(kind('قرآن كل يوم')).toBe('faith moon')
  expect(kind('أخرج مع ماما')).toBe('people heart')
  expect(kind('أكتب يومياتي الإسلامية')).toBe('life sprout')
  expect(kind('حاجة تانية')).toBe('life sprout')
})
