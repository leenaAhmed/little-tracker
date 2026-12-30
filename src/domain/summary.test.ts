import { expect, it } from 'vitest'
import { allTime, monthSummary } from './summary'
import type { AppData, Habit } from './types'

const habit = (id: string, period: 'day' | 'week'): Habit => ({ id, name: id, icon: 'book', group: 'learning', spans: [{ from: '2026-11-01', period, target: 1 }] })
const data: AppData = {
  version: 1,
  habits: [habit('read', 'day'), habit('skin', 'day'), habit('gym', 'week')],
  logs: { '2026-11-29': ['read'], '2026-11-30': ['read'], '2026-12-01': ['read', 'skin'], '2026-12-02': ['read'], '2026-12-03': ['gym', 'deleted'], '2026-12-05': ['skin'] },
}

it('sums up a month', () => {
  const m = monthSummary(data, '2026-12-01', '2026-12-05')
  expect(m).toMatchObject({ steps: 5, activeDays: 4, streak: 2 })
  expect(m.days.slice(0, 6)).toEqual([4, 2, 1, 0, 2, null])
  expect(m.days).toHaveLength(31)
  expect(m.habits.map((h) => [h.habit.id, h.times])).toEqual([['read', 2], ['skin', 2], ['gym', 1]])
})

it('counts a streak across months for all time', () => {
  expect(allTime(data, '2026-12-05')).toEqual({ steps: 7, activeDays: 6, streak: 4 })
  expect(allTime({ ...data, logs: {} }, '2026-12-05')).toEqual({ steps: 0, activeDays: 0, streak: 0 })
})
