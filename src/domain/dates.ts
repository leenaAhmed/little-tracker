import type { Day, Period } from './types.ts'

const pad = (n: number) => String(n).padStart(2, '0')

export const toDay = (d: Date): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Noon, so daylight-saving changes never move the date. */
export const toDate = (day: Day): Date => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export const addDays = (day: Day, n: number): Day => {
  const d = toDate(day)
  d.setDate(d.getDate() + n)
  return toDay(d)
}

export const daysBetween = (a: Day, b: Day): number =>
  Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000)

/** Weeks run Saturday to Friday. */
export const weekStart = (day: Day): Day => addDays(day, -((toDate(day).getDay() + 1) % 7))

export const monthStart = (day: Day): Day => `${day.slice(0, 7)}-01`

export const addMonths = (day: Day, n: number): Day => {
  const d = toDate(monthStart(day))
  d.setMonth(d.getMonth() + n)
  return toDay(d)
}

export const monthEnd = (day: Day): Day => addDays(addMonths(day, 1), -1)

export const periodOf = (day: Day, period: Period): { from: Day; to: Day } => {
  if (period === 'day') return { from: day, to: day }
  if (period === 'month') return { from: monthStart(day), to: monthEnd(day) }
  const from = weekStart(day)
  return { from, to: addDays(from, 6) }
}

export const format = (day: Day, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', options).format(toDate(day))
