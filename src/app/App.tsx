import { useEffect, useState } from 'react'
import { BackHeader } from '../components/BackHeader'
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
import { Reminders } from '../screens/profile/Reminders'
import { SignIn, type OpenSignIn } from '../screens/profile/SignIn'
import { Today } from '../screens/today/Today'
import { TabBar, type TabName } from './TabBar'
import { useBadge } from './useBadge'
import { useToday } from './useToday'

/** Where signing in was asked for, and where it leads back to. */
type SignInFrom = 'today' | 'groups' | 'profile' | 'reminders'

/** What is on screen. A missing day means today, so the screen moves on by itself at midnight. */
type View =
  | { at: 'today'; day?: Day }
  | { at: Exclude<TabName, 'today'> }
  | { at: 'highlights' | 'reminders' }
  | { at: 'signIn'; creating: boolean; from: SignInFrom }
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
  // Signing in and a waiting invite have their own way back.
  const isNew = !data.habits.length && !groups?.length
  const at = isNew && wanted !== 'signIn' && !(wanted === 'groups' && inviteCode()) ? 'today' : wanted
  const day = ('day' in view && view.day) || today
  const from = 'from' in view ? view.from : view.at
  const tab = from === 'highlights' ? 'profile' : from === 'reminders' ? 'today' : from

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [at, tab])

  const openDay = (d: Day) => setView({ at: 'today', day: d === today ? undefined : d })
  const openSignIn = (from: SignInFrom): OpenSignIn => (how) => setView({ at: 'signIn', creating: how === 'new', from })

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
            openReminders={() => setView({ at: 'reminders' })}
            openSignIn={openSignIn('today')}
          />
        )}
        {at === 'month' && <Month today={today} openDay={openDay} />}
        {at === 'highlights' && <Highlights today={today} back={() => setView({ at: 'profile' })} />}
        {at === 'groups' && <Groups today={today} openSignIn={() => openSignIn('groups')('existing')} skipInvite={isNew ? () => setView({ at: 'today' }) : undefined} />}
        {at === 'habits' && <Habits today={today} openHabit={(id) => setView({ at: 'habit', id, from: 'habits' })} />}
        {at === 'profile' && <Profile today={today} openHighlights={() => setView({ at: 'highlights' })} openSignIn={openSignIn('profile')} />}
        {at === 'reminders' && (
          <>
            <BackHeader title="Reminders" back={() => setView({ at: 'today' })} />
            <Reminders openSignIn={openSignIn('reminders')} />
          </>
        )}
        {view.at === 'signIn' && (
          <>
            <BackHeader title="Account" back={() => setView({ at: view.from })} />
            <SignIn startCreating={view.creating} done={() => setView({ at: inviteCode() ? 'groups' : view.from })} />
          </>
        )}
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
