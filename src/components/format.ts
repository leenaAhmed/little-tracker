import type { Goal } from '../domain/habits'

export const percent = (r: number | null) => (r === null ? '–' : `${Math.round(r * 100)}%`)

export const times = (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`

export const goalText = ({ period, target, minutes }: Goal) =>
  (period === 'day' ? 'Every day' : period === 'week' ? `${target} ${target === 1 ? 'day' : 'days'} a week` : `${times(target)} a month`) +
  (minutes ? ` · ${minutes} min` : '')
