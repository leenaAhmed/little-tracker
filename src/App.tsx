import { useEffect, useState } from 'react'
import { Icon, type IconName } from './components/Icon'
import { deleteHabit, isDemo, saveHabit, toggle } from './data/little'
import { useLittle, useToday } from './data/useLittle'
import type { Day } from './domain/types'
import { Habits } from './screens/Habits'
import { Highlights } from './screens/Highlights'
import { Month } from './screens/Month'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'

type Tab = 'today' | 'month' | 'highlights' | 'habits'
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'check' },
  { id: 'month', label: 'Month', icon: 'calendar' },
  { id: 'highlights', label: 'Highlights', icon: 'star' },
  { id: 'habits', label: 'Habits', icon: 'list' },
]

export function App() {
  const today = useToday()
  const { data, user } = useLittle()
  const [tab, setTab] = useState<Tab | 'settings'>('today')
  const [day, setDay] = useState<Day>(today)

  // A new day begins: go to it.
  useEffect(() => setDay(today), [today])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  const openDay = (d: Day) => {
    setDay(d)
    setTab('today')
  }

  return (
    <>
      <main>
        {isDemo && <p className="demo">Sample data. Nothing here is saved.</p>}
        {tab === 'today' && <Today data={data} today={today} day={day} setDay={setDay} toggle={toggle} signedIn={!!user || isDemo} openSettings={() => setTab('settings')} />}
        {tab === 'settings' && <Settings back={() => setTab('today')} />}
        {tab === 'month' && <Month data={data} today={today} openDay={openDay} />}
        {tab === 'highlights' && <Highlights data={data} today={today} />}
        {tab === 'habits' && <Habits habits={data.habits} today={today} save={saveHabit} remove={deleteHabit} />}
      </main>
      <nav className="tabs" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => (t.id === 'today' ? openDay(today) : setTab(t.id))}
          >
            <Icon name={t.icon} />
            {t.label}
          </button>
        ))}
      </nav>
    </>
  )
}
