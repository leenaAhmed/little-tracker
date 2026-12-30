import { useState } from 'react'
import { deleteHabit, saveHabit } from '../../data/actions'
import { isPaused, pause, resume } from '../../domain/habits'
import type { Day, Habit } from '../../domain/types'

export function PauseOrDelete({ habit, today, close }: { habit: Habit; today: Day; close: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const paused = isPaused(habit)
  return (
    <div className="more">
      <button
        type="button"
        onClick={() => {
          saveHabit(paused ? resume(habit, today) : pause(habit, today))
          close()
        }}
      >
        {paused ? 'Resume habit' : 'Pause habit'}
      </button>
      {confirming ? (
        <div className="confirm" role="alert">
          <p>Delete this habit and all its history?</p>
          <button type="button" onClick={() => setConfirming(false)}>Keep it</button>
          <button type="button" className="danger" onClick={() => { deleteHabit(habit.id); close() }}>Delete forever</button>
        </div>
      ) : (
        <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete habit</button>
      )}
    </div>
  )
}
