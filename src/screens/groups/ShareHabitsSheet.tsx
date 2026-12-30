import { useState } from 'react'
import { HabitChecklist } from '../../components/HabitChecklist'
import { Sheet } from '../../components/Sheet'
import { useLittle } from '../../data/store'
import type { Day, Habit } from '../../domain/types'
import { shareable } from './shareable'

/** For the owner: more habits the group can do together. */
export function ShareHabitsSheet({ today, taken, submit, close }: { today: Day; taken: string[]; submit: (habits: Habit[]) => Promise<void>; close: () => void }) {
  const { data } = useLittle()
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const list = shareable(data.habits, today).filter((h) => !taken.includes(h.id))

  return (
    <Sheet title="Share habits" action="Share" disabled={!picked.length || busy} submit={() => { setBusy(true); submit(list.filter((h) => picked.includes(h.id))) }} close={close}>
      <HabitChecklist habits={list} picked={picked} onChange={setPicked} />
    </Sheet>
  )
}
