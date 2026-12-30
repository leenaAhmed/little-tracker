import { expect, it } from 'vitest'
import { starterHabits } from '../domain/habits'
import type { AppData } from '../domain/types'
import { merge, type Remote } from './merge'

const [a, b, c] = starterHabits('2026-05-01')
const data = (habits = [a, b], logs: AppData['logs'] = {}): AppData => ({ version: 1, habits, logs })
const remote = (habits = [a, b], logs = {}): Remote => ({ habits: habits.map((habit) => ({ habit, deleted: false })), logs, notes: {} })
const none = { habits: {}, days: {} }

it('uploads the whole device to an empty account', () => {
  const r = merge(data([a, b], { '2026-05-01': [a.id] }), none, { habits: [], logs: {}, notes: {} }, true)
  expect(Object.keys(r.pending.habits)).toEqual([a.id, b.id])
  expect(Object.keys(r.pending.days)).toEqual(['2026-05-01'])
})
it('on a new phone takes the cloud and keeps steps from both', () => {
  const r = merge(data([a, b, c], { d1: [a.id] }), { habits: {}, days: { d1: 1 } }, remote([b], { d1: [b.id], d0: [b.id] }), true)
  expect(r.data.habits).toEqual([b])
  expect(r.data.logs).toEqual({ d0: [b.id], d1: [b.id, a.id] })
})
it('keeps pending edits and takes everything else from the cloud', () => {
  const mine = { ...a, name: 'Mine' }
  const r = merge(data([mine, b], { d1: [], d2: ['old'] }), { habits: { [a.id]: 1 }, days: { d1: 1 } }, remote([a, { ...b, name: 'Cloud' }], { d1: [a.id], d2: ['new'] }), false)
  expect(r.data.habits.map((h) => h.name)).toEqual(['Mine', 'Cloud'])
  expect(r.data.logs).toEqual({ d1: [], d2: ['new'] })
})
it('respects deletions on both sides', () => {
  expect(merge(data([b]), { habits: { [a.id]: 1 }, days: {} }, remote(), false).data.habits).toEqual([b])
  const gone: Remote = { habits: [{ habit: a, deleted: true }, { habit: b, deleted: false }], logs: {}, notes: {} }
  expect(merge(data(), none, gone, false).data.habits).toEqual([b])
})
it('keeps a habit added offline', () => {
  expect(merge(data([a, b, c]), { habits: { [c.id]: 1 }, days: {} }, remote(), false).data.habits).toEqual([a, b, c])
})
it('merges notes the same way as steps', () => {
  const local = { ...data(), notes: { d1: { [a.id]: 'mine' } } }
  const cloud = { ...remote(), notes: { d1: { [b.id]: 'cloud' }, d2: { [b.id]: 'kept' } } }
  const pending = { habits: {}, days: { d1: 1 } }
  expect(merge(local, pending, cloud, true).data.notes).toEqual({ d1: { [a.id]: 'mine', [b.id]: 'cloud' }, d2: { [b.id]: 'kept' } })
  expect(merge(local, pending, cloud, false).data.notes).toEqual({ d1: { [a.id]: 'mine' }, d2: { [b.id]: 'kept' } })
})
