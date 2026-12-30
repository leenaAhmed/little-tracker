import type { Day } from '../domain/types.ts'

const KEY = 'little:account-prompt'

/** The days someone answered "Not now" to making an account. */
export const dismissedDays = (): Day[] => JSON.parse(localStorage.getItem(KEY) ?? '[]')
export const dismissOn = (day: Day) => localStorage.setItem(KEY, JSON.stringify([...dismissedDays(), day]))
