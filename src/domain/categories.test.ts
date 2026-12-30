import { expect, it } from 'vitest'
import { categoryOf, inCategory, isQuran, sharedCategory } from './categories'
import { starterHabits } from './habits'

it('places habits saved before there were six categories', () => {
  expect(categoryOf({ id: 'x', group: 'quran' })).toBe('faith')
  expect(categoryOf({ id: 'x', group: 'out' })).toBe('people')
  expect(categoryOf({ id: 'skin', group: 'care' })).toBe('care')
  expect(categoryOf({ id: 'gym', group: 'care' })).toBe('health')
})

it('keeps the category someone chose', () => {
  expect(categoryOf({ id: 'gym', ...inCategory('care') })).toBe('care')
  expect(categoryOf({ id: 'x', ...inCategory('life') })).toBe('life')
})

it('reads shared habits from before and after', () => {
  expect(sharedCategory({ key: 'x', category: 'out' })).toBe('people')
  expect(sharedCategory({ key: 'gym', category: 'care' })).toBe('health')
  expect(sharedCategory({ key: 'x', category: 'life' })).toBe('life')
})

it('always saves a group older versions know', () => {
  for (const c of ['faith', 'learning', 'health', 'care', 'people', 'life'] as const) {
    expect(['quran', 'learning', 'care', 'out']).toContain(inCategory(c).group)
  }
})

it('tells Quran habits apart', () => {
  const [read] = starterHabits('2026-12-01')
  expect(isQuran(read)).toBe(true)
  expect(isQuran({ ...read, id: 'x', name: 'حفظ القرآن' })).toBe(true)
  expect(isQuran({ ...read, id: 'x', name: 'الصلاة في وقتها' })).toBe(false)
})
