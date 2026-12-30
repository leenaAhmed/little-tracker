import { useEffect, useState } from 'react'
import { CalendarDays, CircleCheck, ListChecks, Star, Users, type LucideIcon } from 'lucide-react'
import { deleteHabit, isDemo, saveHabit, toggle } from './data/little'
import { inviteCode, useGroups } from './data/groups'
import { useLittle, useToday } from './data/useLittle'
import type { Day } from './domain/types'
import { Groups } from './screens/Groups'
import { HabitDetails } from './screens/HabitDetails'
import { Habits } from './screens/Habits'
import { Highlights } from './screens/Highlights'
import { Month } from './screens/Month'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'

type TabName = 'today' | 'month' | 'highlights' | 'groups' | 'habits'
const TABS: { id: TabName; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', Icon: CircleCheck },
  { id: 'month', label: 'Month', Icon: CalendarDays },
  { id: 'highlights', label: 'Highlights', Icon: Star },
  { id: 'groups', label: 'Groups', Icon: Users },
  { id: 'habits', label: 'Habits', Icon: ListChecks },
]

export function App() {
  const today = useToday()
  const { data, user, owner } = useLittle()
  const { groups } = useGroups()
  const shared = new Set(groups?.flatMap((g) => g.habits.map((h) => h.mine ?? '')))
  const [tab, setTab] = useState<TabName | 'settings'>(inviteCode() ? 'groups' : 'today')
  const [day, setDay] = useState<Day>(today)

  const [openId, setOpenId] = useState<string | null>(null)
  const open = data.habits.find((h) => h.id === openId)

  // A new day begins: go to it.
  useEffect(() => setDay(today), [today])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, openId])

  const openDay = (d: Day) => {
    setDay(d)
    setOpenId(null)
    setTab('today')
  }

  return (
    <>
      <main>
        {isDemo && <p className="demo">Sample data. Nothing here is saved.</p>}
        {open && <HabitDetails habit={open} data={data} today={today} day={tab === 'today' ? day : today} backLabel={tab === 'today' ? 'Today' : 'Habits'} back={() => setOpenId(null)} />}
        {!open && tab === 'today' && <Today data={data} today={today} day={day} setDay={setDay} toggle={toggle} openHabit={setOpenId} shared={shared} loading={!!user && !owner && !isDemo} signedIn={!!user} openSettings={() => setTab('settings')} />}
        {tab === 'settings' && <Settings back={() => setTab('today')} />}
        {tab === 'month' && <Month data={data} today={today} openDay={openDay} />}
        {tab === 'highlights' && <Highlights data={data} today={today} />}
        {tab === 'groups' && <Groups today={today} openSettings={() => setTab('settings')} />}
        {!open && tab === 'habits' && <Habits habits={data.habits} today={today} save={saveHabit} remove={deleteHabit} openHabit={setOpenId} />}
      </main>
      <nav className="tabs" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => (t.id === 'today' ? openDay(today) : (setOpenId(null), setTab(t.id)))}
          >
            <t.Icon aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </nav>
    </>
  )
}
