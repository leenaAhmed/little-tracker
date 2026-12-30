import { useEffect, useState } from 'react'
import { inviteCode } from '../data/invite'
import { isDemo, useLittle } from '../data/store'
import type { Day } from '../domain/types'
import { Groups } from '../screens/groups/Groups'
import { HabitDetails } from '../screens/habit/HabitDetails'
import { Habits } from '../screens/Habits'
import { Highlights } from '../screens/Highlights'
import { Month } from '../screens/Month'
import { Settings } from '../screens/settings/Settings'
import { Today } from '../screens/today/Today'
import { TabBar, type TabName } from './TabBar'
import { useBadge } from './useBadge'
import { useToday } from './useToday'

/** What is on screen. A missing day means today, so the screen moves on by itself at midnight. */
type View =
  | { at: 'today'; day?: Day }
  | { at: Exclude<TabName, 'today'> | 'settings' }
  | { at: 'habit'; id: string; from: 'today'; day?: Day }
  | { at: 'habit'; id: string; from: 'habits'; day?: undefined }

export function App() {
  const today = useToday()
  const { data } = useLittle()
  const [view, setView] = useState<View>(inviteCode() ? { at: 'groups' } : { at: 'today' })
  useBadge(today)

  const habit = view.at === 'habit' ? data.habits.find((h) => h.id === view.id) : undefined
  // A habit deleted from its own page leaves nothing to show: fall back to where it was opened.
  const at = view.at === 'habit' && !habit ? view.from : view.at
  const day = ('day' in view && view.day) || today
  const tab = view.at === 'habit' ? view.from : view.at

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [at, tab])

  const openDay = (d: Day) => setView({ at: 'today', day: d === today ? undefined : d })
  const openSettings = () => setView({ at: 'settings' })

  return (
    <>
      <main>
        {isDemo && <p className="demo">Sample data. Nothing here is saved.</p>}
        {at === 'today' && (
          <Today
            today={today}
            day={day}
            openDay={openDay}
            openHabit={(id) => setView({ at: 'habit', id, from: 'today', day: day === today ? undefined : day })}
            openSettings={openSettings}
          />
        )}
        {at === 'month' && <Month today={today} openDay={openDay} />}
        {at === 'highlights' && <Highlights today={today} />}
        {at === 'groups' && <Groups today={today} openSettings={openSettings} />}
        {at === 'habits' && <Habits today={today} openHabit={(id) => setView({ at: 'habit', id, from: 'habits' })} />}
        {at === 'settings' && <Settings back={() => setView({ at: 'today' })} />}
        {at === 'habit' && habit && view.at === 'habit' && (
          <HabitDetails
            habit={habit}
            today={today}
            day={day}
            backLabel={view.from === 'today' ? 'Today' : 'Habits'}
            back={() => setView(view.from === 'today' ? { at: 'today', day: view.day } : { at: 'habits' })}
          />
        )}
      </main>
      <TabBar current={tab} open={(name) => setView({ at: name })} />
    </>
  )
}
