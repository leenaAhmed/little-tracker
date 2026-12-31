import { expect, it } from 'vitest'
import { addDays } from '../../../src/domain/dates'
import { starterHabits } from '../../../src/domain/habits'
import { checkinAt, checkinDue, checkinMessage } from './checkin'

const today = '2026-12-30'
const habits = starterHabits('2026-11-01')
const settings = { checkin: true, nudge_at: '18:00', night_at: '21:00' }
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const at = checkinAt('me', today)
const due = (over: object = {}, logs = {}, now = clock(at), list = habits) => checkinDue({ habits: list, logs }, { ...settings, ...over }, 'me', today, now)

it('comes at a different time each day, between 11:00 and 16:00', () => {
  const times = Array.from({ length: 60 }, (_, i) => checkinAt('me', addDays(today, i)))
  expect(Math.min(...times)).toBeGreaterThanOrEqual(11 * 60)
  expect(Math.max(...times)).toBeLessThan(16 * 60)
  expect(new Set(times).size).toBeGreaterThan(40)
  expect(checkinAt('me', today)).not.toBe(checkinAt('sara', today))
})

it('comes while something is left today, even after a first step', () => {
  expect(due()).toBe(true)
  expect(due({}, { [today]: [habits[0].id] })).toBe(true)
  expect(due({}, { [today]: habits.map((h) => h.id) })).toBe(false)
  expect(due({}, { [today]: [] })).toBe(true)
  expect(due({}, {}, clock(at - 1))).toBe(false)
  expect(due({}, {}, clock(at + 30))).toBe(false)
  expect(due({}, {}, clock(at), [])).toBe(false)
})

it('can be switched off, and keeps away from other reminders', () => {
  expect(due({ checkin: false })).toBe(false)
  expect(due({ checkin: undefined })).toBe(false)
  expect(due({ nudge_at: clock(at + 40) })).toBe(false)
  expect(due({}, {}, clock(at), habits.map((h) => ({ ...h, remindAt: clock(at - 20) })))).toBe(false)
})

it('does not repeat itself, and mentions a group only when there is one', () => {
  const titles = Array.from({ length: 7 }, (_, i) => checkinMessage(i).title)
  expect(new Set(titles).size).toBe(7)
  expect(checkinMessage(2, { name: 'العيلة', steps: 3 }).title + checkinMessage(2, { name: 'العيلة', steps: 3 }).body).toMatch(/العيلة.*3 خطوات/)
  expect(checkinMessage(2, { name: 'العيلة', steps: 0 }).title).toContain('العيلة')
  expect(checkinMessage(3, { name: 'العيلة', steps: 3 }).title).not.toContain('العيلة')
})
