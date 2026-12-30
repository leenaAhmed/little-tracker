import { describe, expect, it } from 'vitest'
import { demoData } from '../data/demo'
import { addDays, weekStart } from './dates.ts'
import { changeGoal, pause, resume } from './habits.ts'
import { dayRatio, highlights, monthScore, ratio, streak } from './progress.ts'
import type { AppData, Day, Habit, Period } from './types.ts'

const habit = (period: Period, target: number, from: Day = '2026-01-01', to?: Day): Habit => ({
  id: 'h', name: 'H', icon: 'sprout', group: 'care', spans: [{ period, target, from, to }],
})
const log = (...days: Day[]): AppData['logs'] => Object.fromEntries(days.map((d) => [d, ['h']]))
const range = (from: Day, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('weeks', () => {
  it('start on Saturday', () => {
    expect(weekStart('2026-12-30')).toBe('2026-12-26')
    expect(weekStart('2026-12-26')).toBe('2026-12-26')
    expect(weekStart('2026-12-25')).toBe('2026-12-19')
  })
})

describe('monthScore', () => {
  it('is 100% when every week meets its goal, in every month', () => {
    const days = range('2025-12-27', 371).filter((d) => ['Sat', 'Mon', 'Wed'].includes(new Date(d + 'T12:00').toDateString().slice(0, 3)))
    for (let m = 1; m <= 12; m++) {
      const month = `2026-${String(m).padStart(2, '0')}-01`
      expect(ratio(monthScore(habit('week', 3, '2025-12-01'), log(...days), month, '2027-02-01'))).toBe(1)
    }
  })
  it('does not let one busy week cover a missed one', () => {
    const s = monthScore(habit('week', 3), log(...range('2026-05-02', 7)), '2026-05-01', '2026-07-01')
    expect(s.done).toBe(3)
    expect(s.target).toBeGreaterThanOrEqual(12)
  })
  it('counts each week in exactly one month', () => {
    let weeks = 0
    for (let m = 1; m <= 12; m++) weeks += monthScore(habit('week', 1, '2025-01-01'), {}, `2026-${String(m).padStart(2, '0')}-01`, '2027-06-01').target
    expect(weeks).toBe(52)
  })
  it('ignores an unfinished period until its goal is met', () => {
    expect(monthScore(habit('day', 1, '2026-05-01'), log('2026-05-01'), '2026-05-01', '2026-05-02')).toEqual({ done: 1, target: 1 })
    expect(monthScore(habit('month', 2), log('2026-05-03'), '2026-05-01', '2026-05-20').target).toBe(0)
    expect(monthScore(habit('month', 2), log('2026-05-03', '2026-05-09'), '2026-05-01', '2026-05-20')).toEqual({ done: 2, target: 2 })
    expect(monthScore(habit('month', 2), log('2026-05-03'), '2026-05-01', '2026-06-01')).toEqual({ done: 1, target: 2 })
  })
  it('ignores days before the start and after a pause', () => {
    expect(monthScore(habit('day', 1, '2026-05-10', '2026-05-19'), {}, '2026-05-01', '2026-06-01').target).toBe(10)
  })
  it('handles leap February and daylight-saving months', () => {
    expect(monthScore(habit('day', 1, '2024-01-01'), {}, '2024-02-01', '2024-04-01').target).toBe(29)
    expect(monthScore(habit('day', 1), {}, '2026-04-01', '2026-06-01').target).toBe(30)
    expect(monthScore(habit('day', 1), {}, '2026-10-01', '2026-12-01').target).toBe(31)
  })
})

describe('streak', () => {
  const today = '2026-05-20' // Wednesday
  it('counts days back, and today only once done', () => {
    const h = habit('day', 1)
    expect(streak(h, log(...range('2026-05-15', 5)), today)).toBe(5)
    expect(streak(h, log(...range('2026-05-15', 6)), today)).toBe(6)
    expect(streak(h, log('2026-05-15', '2026-05-16', '2026-05-18', '2026-05-19'), today)).toBe(2)
    expect(streak(h, log('2026-05-18'), today)).toBe(0)
  })
  it('counts weeks for a weekly goal', () => {
    const days = ['2026-05-02', '2026-05-04', '2026-05-09', '2026-05-11']
    expect(streak(habit('week', 2), log(...days, '2026-05-16'), today)).toBe(2)
    expect(streak(habit('week', 2), log(...days, '2026-05-16', '2026-05-17'), today)).toBe(3)
  })
  it('stops at the start and is zero while paused', () => {
    expect(streak(habit('day', 1, '2026-05-19'), log(...range('2026-05-10', 11)), today)).toBe(2)
    expect(streak(habit('day', 1, '2026-05-01', '2026-05-19'), log(...range('2026-05-10', 10)), today)).toBe(0)
  })
  it('counts a week once when its goal changed midway', () => {
    const h = changeGoal(habit('week', 7), { period: 'week', target: 6 }, '2026-05-13')
    expect(streak(h, log(...range('2026-05-09', 12)), today)).toBe(1)
  })
})

describe('changing a habit', () => {
  it('keeps the old goal for past months', () => {
    const h = changeGoal(habit('week', 3), { period: 'week', target: 5 }, '2026-06-06')
    const before = monthScore(habit('week', 3), {}, '2026-04-01', '2026-07-01')
    expect(monthScore(h, {}, '2026-04-01', '2026-07-01')).toEqual(before)
    expect(h.spans).toHaveLength(2)
  })
  it('replaces a goal set the same day', () => {
    const h = changeGoal(habit('week', 3, '2026-05-01'), { period: 'day', target: 1 }, '2026-05-01')
    expect(h.spans).toEqual([{ period: 'day', target: 1, minutes: undefined, from: '2026-05-01' }])
  })
  it('undoes a pause made the same day', () => {
    const h = habit('week', 3)
    expect(resume(pause(h, '2026-05-05'), '2026-05-05').spans).toEqual([{ ...h.spans[0], minutes: undefined, to: undefined }].map(({ to: _, ...s }) => s))
    const fresh = habit('day', 1, '2026-05-05')
    expect(resume(pause(fresh, '2026-05-05'), '2026-05-05').spans[0].to).toBeUndefined()
  })
})

describe('summaries', () => {
  it('dayRatio looks at daily habits only', () => {
    expect(dayRatio([habit('week', 3)], {}, '2026-05-01')).toBeNull()
    expect(dayRatio([habit('day', 1)], log('2026-05-01'), '2026-05-01')).toBe(1)
  })
  it('highlights covers six months and stays within 0–100%', () => {
    const h = highlights(demoData('2026-12-30'), '2026-12-30')
    expect(h.months.map((m) => m.month)).toEqual(['2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01'])
    for (const m of h.months) expect(m.ratio).toSatisfy((r: number) => r > 0 && r <= 1)
    expect(h.best && h.steadiest && h.improved).toBeTruthy()
  })
  it('highlights is empty on day one', () => {
    const h = highlights({ version: 1, habits: [habit('day', 1, '2026-05-05')], logs: {} }, '2026-05-05')
    expect(h).toMatchObject({ times: 0, minutes: 0, activeDays: 0, best: undefined, steadiest: undefined, improved: undefined })
  })
})
