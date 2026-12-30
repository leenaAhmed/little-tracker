import { expect, it } from 'vitest'
import { habitIdeas } from './habits'

it('suggests only general habits', () => {
  const names = habitIdeas('2026-12-01').map((h) => h.name)
  expect(names).toContain('Read a book')
  for (const personal of ['Study Spanish', 'Career path study', 'Out with Mama']) expect(names).not.toContain(personal)
})
