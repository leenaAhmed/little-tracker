import type { Day } from '../domain/types.ts'

const KEY = 'little:account-prompt'

/** The days someone answered "Not now" to making an account. */
export const dismissedDays = (): Day[] => JSON.parse(localStorage.getItem(KEY) ?? '[]')
export const dismissOn = (day: Day) => localStorage.setItem(KEY, JSON.stringify([...dismissedDays(), day]))

const REMINDERS_KEY = 'little:no-reminders'

/** Said no to reminders on this phone, or turned them off: don't offer them again. */
export const saidNoToReminders = () => localStorage.getItem(REMINDERS_KEY) === 'yes'
export const sayNoToReminders = () => localStorage.setItem(REMINDERS_KEY, 'yes')
