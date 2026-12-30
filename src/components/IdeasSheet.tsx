import { useState } from 'react'
import { addHabits } from '../data/little'
import { useLittle } from '../data/useLittle'
import { habitIdeas } from '../domain/habits'
import type { Day } from '../domain/types'
import { HabitChecklist } from './HabitChecklist'
import { Sheet } from './Sheet'

export function IdeasSheet({ today, close }: { today: Day; close: () => void }) {
  const { data } = useLittle()
  const [picked, setPicked] = useState<string[]>([])
  const ideas = habitIdeas(today).filter((i) => !data.habits.some((h) => h.id === i.id))

  return (
    <Sheet
      title="Ideas"
      action={picked.length ? `Add ${picked.length}` : 'Add'}
      disabled={!picked.length}
      submit={() => { addHabits(ideas.filter((i) => picked.includes(i.id))); close() }}
      close={close}
    >
      {ideas.length ? (
        <>
          <p className="hint">Pick a few to start. You can change how often later.</p>
          <HabitChecklist habits={ideas} picked={picked} onChange={setPicked} />
        </>
      ) : (
        <p className="empty">You already have all of these.</p>
      )}
    </Sheet>
  )
}
