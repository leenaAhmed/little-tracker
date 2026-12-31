import { useState } from 'react'
import { deleteHabit, saveHabit } from '../../data/actions'
import { isPaused, pause, resume } from '../../domain/habits'
import type { Day, Habit } from '../../domain/types'

/** At the end of a habit's page. After deleting, the app goes back to where the page was opened from. */
export function PauseOrDelete({ habit, today }: { habit: Habit; today: Day }) {
  const [confirming, setConfirming] = useState(false)
  const paused = isPaused(habit)
  return (
    <div className="more">
      <button
        type="button"
        onClick={() => saveHabit(paused ? resume(habit, today) : pause(habit, today))}
      >
        {paused ? 'Resume habit' : 'Pause habit'}
      </button>
      {confirming ? (
        <div className="confirm" role="alert">
          <p>Delete this habit and all its history?</p>
          <button type="button" onClick={() => setConfirming(false)}>Keep it</button>
          <button type="button" className="danger" onClick={() => deleteHabit(habit.id)}>Delete forever</button>
        </div>
      ) : (
        <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete habit</button>
      )}
    </div>
  )
}
