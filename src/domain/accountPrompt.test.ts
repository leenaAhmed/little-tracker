import { expect, it } from 'vitest'
import { accountPrompt } from './accountPrompt'

const used = (...days: number[]) => Object.fromEntries(days.map((d) => [`2026-12-0${d}`, ['gym']]))

it('waits for the first step', () => {
  expect(accountPrompt({}, [])).toBe(null)
  expect(accountPrompt({ '2026-12-01': [] }, [])).toBe(null)
  expect(accountPrompt(used(1), [])).toBe('keep')
})

it('comes back once, after three more days of use', () => {
  expect(accountPrompt(used(1, 2, 3), ['2026-12-01'])).toBe(null)
  expect(accountPrompt(used(1, 2, 3, 6), ['2026-12-01'])).toBe('friends')
  expect(accountPrompt(used(1, 2, 3, 6, 7, 8, 9), ['2026-12-01', '2026-12-06'])).toBe(null)
})
