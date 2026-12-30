import { useState } from 'react'
import { deleteHabit, saveHabit } from '../data/little'
import type { Day } from '../domain/types'
import { HabitSheet } from './HabitSheet'
import { IdeasSheet } from './IdeasSheet'

/** Today, before there are any habits. */
export function FirstSteps({ today, loading, signedIn, openSettings }: { today: Day; loading: boolean; signedIn: boolean; openSettings: () => void }) {
  const [sheet, setSheet] = useState<'own' | 'ideas' | null>(null)
  if (loading) return <p className="empty">Getting your habits…</p>

  return (
    <div className="first">
      <div className="growing" aria-hidden="true"><i /><i /><i /></div>
      <h1>Start with one small step</h1>
      <p>Add something you want to do more often, and check it off as you go.</p>
      <button className="primary" onClick={() => setSheet('own')}>Add my first habit</button>
      <button className="soft" onClick={() => setSheet('ideas')}>Pick from ideas</button>
      {!signedIn && <button className="link center" onClick={openSettings}>I already have an account</button>}
      {sheet === 'own' && <HabitSheet habit={null} today={today} save={saveHabit} remove={deleteHabit} close={() => setSheet(null)} />}
      {sheet === 'ideas' && <IdeasSheet today={today} close={() => setSheet(null)} />}
    </div>
  )
}
