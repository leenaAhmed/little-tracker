import { useEffect, useState, useSyncExternalStore } from 'react'
import { toDay } from '../domain/dates'
import type { Day } from '../domain/types'
import { getState, subscribe } from './little'

export const useLittle = () => useSyncExternalStore(subscribe, getState)

/** Today's date, kept right when the app is reopened or left open past midnight. */
export function useToday(): Day {
  const [today, setToday] = useState(() => toDay(new Date()))
  useEffect(() => {
    const check = () => setToday(toDay(new Date()))
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}
