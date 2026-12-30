import { useEffect } from 'react'
import { isDemo, useLittle } from '../data/store'
import { needsToday } from '../domain/progress'
import type { Day } from '../domain/types'

/** Shows how many habits still need doing today on the app's icon, where the phone allows it. */
export function useBadge(today: Day) {
  const { data } = useLittle()
  const left = needsToday(data.habits, data.logs, today).length
  useEffect(() => {
    // iPhones show it once Little is on the Home Screen with notifications allowed.
    if (isDemo || !('setAppBadge' in navigator)) return
    navigator.setAppBadge(left).catch(() => {})
  }, [left])
}
