import { CalendarDays, CircleCheck, ListChecks, UserRound, Users, type LucideIcon } from 'lucide-react'

export type TabName = 'today' | 'month' | 'groups' | 'habits' | 'profile'

const TABS: { name: TabName; label: string; Icon: LucideIcon }[] = [
  { name: 'today', label: 'Today', Icon: CircleCheck },
  { name: 'month', label: 'Month', Icon: CalendarDays },
  { name: 'groups', label: 'Groups', Icon: Users },
  { name: 'habits', label: 'Habits', Icon: ListChecks },
  { name: 'profile', label: 'Profile', Icon: UserRound },
]

export const TabBar = ({ current, open }: { current: string; open: (name: TabName) => void }) => (
  <nav className="tabs" aria-label="Main">
    {TABS.map(({ name, label, Icon }) => (
      <button key={name} aria-current={current === name ? 'page' : undefined} onClick={() => open(name)}>
        <Icon aria-hidden="true" />
        {label}
      </button>
    ))}
  </nav>
)
