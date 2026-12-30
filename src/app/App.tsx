import { useEffect, useState } from 'react'
import { useGroups } from '../data/groups'
import { inviteCode } from '../data/invite'
import { isDemo, useLittle } from '../data/store'
import type { Day } from '../domain/types'
import { Groups } from '../screens/groups/Groups'
import { HabitDetails } from '../screens/habit/HabitDetails'
import { Habits } from '../screens/Habits'
import { Highlights } from '../screens/Highlights'
import { Month } from '../screens/Month'
import { Profile } from '../screens/profile/Profile'
import { Today } from '../screens/today/Today'
import { TabBar, type TabName } from './TabBar'
import { useBadge } from './useBadge'
import { useToday } from './useToday'

/** What is on screen. A missing day means today, so the screen moves on by itself at midnight. */
type View =
  | { at: 'today'; day?: Day }
  | { at: Exclude<TabName, 'today'> }
  | { at: 'profile'; signIn?: 'existing' | 'new' }
  | { at: 'habit'; id: string; from: 'today'; day?: Day }
  | { at: 'habit'; id: string; from: 'habits'; day?: undefined }

export function App() {
  const today = useToday()
  const { data } = useLittle()
  const { groups } = useGroups()
  const [view, setView] = useState<View>(inviteCode() ? { at: 'groups' } : { at: 'today' })
  useBadge(today)

  const habit = view.at === 'habit' ? data.habits.find((h) => h.id === view.id) : undefined
  // A habit deleted from its own page leaves nothing to show: fall back to where it was opened.
  const wanted = view.at === 'habit' && !habit ? view.from : view.at
  // Until there is a habit or a group, the other tabs are empty: no tab bar, only the first steps.
  // The profile (to sign in) and a waiting invite have their own way back.
  const isNew = !data.habits.length && !groups?.length
  const at = isNew && wanted !== 'profile' && !(wanted === 'groups' && inviteCode()) ? 'today' : wanted
  const day = ('day' in view && view.day) || today
  const tab = view.at === 'habit' ? view.from : view.at

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [at, tab])

  const openDay = (d: Day) => setView({ at: 'today', day: d === today ? undefined : d })
  const openSignIn = (signIn: 'existing' | 'new') => setView({ at: 'profile', signIn })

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
            openProfile={() => setView({ at: 'profile' })}
            openSignIn={openSignIn}
          />
        )}
        {at === 'month' && <Month today={today} openDay={openDay} />}
        {at === 'highlights' && <Highlights today={today} />}
        {at === 'groups' && <Groups today={today} openSignIn={() => openSignIn('existing')} skipInvite={isNew ? () => setView({ at: 'today' }) : undefined} />}
        {at === 'habits' && <Habits today={today} openHabit={(id) => setView({ at: 'habit', id, from: 'habits' })} />}
        {at === 'profile' && <Profile today={today} signIn={view.at === 'profile' ? view.signIn : undefined} back={() => setView({ at: isNew && inviteCode() ? 'groups' : 'today' })} signedIn={() => inviteCode() && setView({ at: 'groups' })} />}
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
      {!isNew && <TabBar current={tab} open={(name) => setView({ at: name })} />}
    </>
  )
}
