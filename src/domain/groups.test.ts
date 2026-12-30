import { expect, it } from 'vitest'
import { addDays } from './dates'
import { findMatch, standings, weekTotal, type Group } from './groups'
import { habitIdeas, pause } from './habits'

const week = '2026-12-26' // Saturday
const today = '2026-12-30'
const shared = (id: string, period: 'day' | 'week', target: number) => ({ id, key: id, name: id, icon: 'book', category: 'care' as const, period, target, minutes: null, mine: null })
const steps = (member: string, habit: string, ...offsets: number[]) => offsets.map((n) => ({ member, habit, day: addDays(week, n) }))
const group = (done: Group['done']): Group => ({
  id: 'g', name: 'G', code: '', owner: 'a', done, habits: [shared('read', 'day', 1), shared('gym', 'week', 3)],
  members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }],
})

it('caps each habit at its weekly goal and ignores other weeks', () => {
  const g = group([...steps('a', 'gym', 0, 1, 2, 3, 4), ...steps('a', 'read', -1, 7), ...steps('b', 'read', 0, 1, 2, 3)])
  expect(weekTotal(g)).toBe(10)
  expect(standings(g, week, today).map((s) => [s.id, s.steps, s.rank])).toEqual([['b', 4, 1], ['a', 3, 2], ['c', 0, 3]])
})
it('shares a place on a tie', () => {
  const g = group([...steps('a', 'read', 0), ...steps('c', 'gym', 1)])
  expect(standings(g, week, today).map((s) => s.rank)).toEqual([1, 1, 3])
})
it('knows who still has something left today', () => {
  const board = standings(group(steps('a', 'read', 4)), week, today)
  expect(board.map((s) => [s.id, s.leftToday])).toEqual([['a', 0], ['b', 1], ['c', 1]])
})
it('reuses a habit I have, by built-in id or name, unless paused', () => {
  const [quran] = habitIdeas('2026-12-01')
  expect(findMatch([quran], { ...shared('x', 'day', 1), key: 'quran-read' })).toBe(quran)
  expect(findMatch([quran], { ...shared('x', 'day', 1), name: ' read quran ' })).toBe(quran)
  expect(findMatch([quran], shared('x', 'day', 1))).toBeUndefined()
  expect(findMatch([pause(quran, today)], { ...shared('x', 'day', 1), key: 'quran-read' })).toBeUndefined()
})
