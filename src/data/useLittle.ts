import { useCallback, useEffect, useState } from 'react'
import { toDay } from '../domain/dates'
import { starterHabits } from '../domain/habits'
import type { AppData, Day, Habit } from '../domain/types'
import { demoStore } from './demo'
import { deviceStore } from './store'

export const isDemo = new URLSearchParams(location.search).has('demo')
const store = isDemo ? demoStore(toDay(new Date())) : deviceStore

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

export function useLittle(today: Day) {
  const [data, setData] = useState<AppData>(
    () => store.load() ?? { version: 1, habits: starterHabits(today), logs: {} },
  )
  useEffect(() => {
    store.save(data)
  }, [data])

  const toggle = useCallback((id: string, day: Day) => {
    setData((d) => {
      const ids = d.logs[day] ?? []
      const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
      return { ...d, logs: { ...d.logs, [day]: next } }
    })
  }, [])

  const saveHabit = useCallback((habit: Habit) => {
    setData((d) => ({
      ...d,
      habits: d.habits.some((h) => h.id === habit.id)
        ? d.habits.map((h) => (h.id === habit.id ? habit : h))
        : [...d.habits, habit],
    }))
  }, [])

  const deleteHabit = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      habits: d.habits.filter((h) => h.id !== id),
      logs: Object.fromEntries(Object.entries(d.logs).map(([day, ids]) => [day, ids.filter((x) => x !== id)])),
    }))
  }, [])

  return { data, toggle, saveHabit, deleteHabit }
}
