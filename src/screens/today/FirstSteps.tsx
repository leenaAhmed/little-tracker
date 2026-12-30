import { useState } from 'react'
import { isDemo, useLittle } from '../../data/store'
import type { Day } from '../../domain/types'
import { HabitSheet } from '../habit/HabitSheet'
import { IdeasSheet } from '../habit/IdeasSheet'

/** Today, before there are any habits. */
export function FirstSteps({ today, openSettings }: { today: Day; openSettings: () => void }) {
  const [sheet, setSheet] = useState<'own' | 'ideas' | null>(null)
  const { user, owner } = useLittle()
  // Signed in on a new phone: the habits are on their way.
  if (user && !owner && !isDemo) return <p className="empty">Getting your habits…</p>

  return (
    <div className="first">
      <div className="growing" aria-hidden="true"><i /><i /><i /></div>
      <h1>Start with one small step</h1>
      <p>Add something you want to do more often, and check it off as you go.</p>
      <button className="primary" onClick={() => setSheet('own')}>Add my first habit</button>
      <button className="soft" onClick={() => setSheet('ideas')}>Pick from ideas</button>
      {!user && <button className="link center" onClick={openSettings}>I already have an account</button>}
      {sheet === 'own' && <HabitSheet today={today} close={() => setSheet(null)} />}
      {sheet === 'ideas' && <IdeasSheet today={today} close={() => setSheet(null)} />}
    </div>
  )
}
