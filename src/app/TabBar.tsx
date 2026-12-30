import { CalendarDays, CircleCheck, ListChecks, Star, Users, type LucideIcon } from 'lucide-react'

export type TabName = 'today' | 'month' | 'highlights' | 'groups' | 'habits'

const TABS: { name: TabName; label: string; Icon: LucideIcon }[] = [
  { name: 'today', label: 'Today', Icon: CircleCheck },
  { name: 'month', label: 'Month', Icon: CalendarDays },
  { name: 'highlights', label: 'Highlights', Icon: Star },
  { name: 'groups', label: 'Groups', Icon: Users },
  { name: 'habits', label: 'Habits', Icon: ListChecks },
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
