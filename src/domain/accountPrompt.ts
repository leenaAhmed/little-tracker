import type { AppData, Day } from './types.ts'

/** Days of use between the first suggestion and the last one. */
const DAYS_BETWEEN = 3

/**
 * When to suggest an account to someone without one: after the first step, there is progress to keep.
 * After "Not now", once more when they have kept going. Then never again.
 */
export function accountPrompt(logs: AppData['logs'], dismissed: Day[]): 'keep' | 'friends' | null {
  const used = Object.keys(logs).filter((d) => logs[d].length > 0)
  if (!dismissed.length) return used.length ? 'keep' : null
  if (dismissed.length > 1) return null
  return used.filter((d) => d > dismissed[0]).length >= DAYS_BETWEEN ? 'friends' : null
}
