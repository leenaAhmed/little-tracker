import { expect, it } from 'vitest'
import { changeGoal, currentGoal, habitIdeas, pause, resume } from './habits'
import type { Habit } from './types'

it('suggests only general habits', () => {
  const names = habitIdeas('2026-12-01').map((h) => h.name)
  expect(names).toContain('Read a book')
  for (const personal of ['Study Spanish', 'Career path study', 'Out with Mama']) expect(names).not.toContain(personal)
})

it('keeps a goal changed on the same day as pausing', () => {
  const gym: Habit = { id: 'gym', name: 'Gym', icon: 'dumbbell', group: 'care', spans: [{ period: 'week', target: 2, from: '2026-01-01' }] }
  const paused = pause(changeGoal(gym, { period: 'week', target: 5 }, '2026-03-10'), '2026-03-10')
  expect(currentGoal(paused).target).toBe(5)
  expect(paused.spans[0]).toMatchObject({ target: 2, to: '2026-03-09' })
  for (const day of ['2026-03-10', '2026-03-20']) {
    const resumed = resume(paused, day)
    expect(currentGoal(resumed)).toMatchObject({ target: 5, from: day })
    expect(resumed.spans[0]).toMatchObject({ target: 2, to: '2026-03-09' })
  }
})
