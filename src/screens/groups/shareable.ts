import { canShare } from '../../domain/groups'
import { habitIdeas, isPaused } from '../../domain/habits'
import type { Day, Habit } from '../../domain/types'

/** My own habits first, then ideas I don't have yet. */
export const shareable = (mine: Habit[], today: Day): Habit[] => [
  ...mine.filter((h) => canShare(h) && !isPaused(h)),
  ...habitIdeas(today).filter((i) => canShare(i) && !mine.some((h) => h.id === i.id)),
]
