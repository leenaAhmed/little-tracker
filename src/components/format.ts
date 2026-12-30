import type { Goal } from '../domain/habits'

export const percent = (r: number | null) => (r === null ? '–' : `${Math.round(r * 100)}%`)

export const times = (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`

export const frequencyText = ({ period, target }: Goal) =>
  period === 'day' ? 'Every day' : period === 'week' ? `${target} ${target === 1 ? 'day' : 'days'} a week` : `${times(target)} a month`

export const goalText = (goal: Goal) => frequencyText(goal) + (goal.minutes ? ` · ${goal.minutes} min` : '')
