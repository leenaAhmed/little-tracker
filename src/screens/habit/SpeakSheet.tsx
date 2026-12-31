import { useEffect, useRef, useState } from 'react'
import { HabitChecklist } from '../../components/HabitChecklist'
import { Sheet } from '../../components/Sheet'
import { addHabits } from '../../data/actions'
import { spokenHabits } from '../../domain/spoken'
import type { Day } from '../../domain/types'

interface Props {
  today: Day
  /** What was already typed as a name. */
  start: string
  close: () => void
}

/**
 * Habits from a sentence. The voice part is the phone keyboard's own microphone:
 * it's free, knows Arabic, and works in Home Screen apps, where iPhone has no speech recognition for web pages.
 */
export function SpeakSheet({ today, start, close }: Props) {
  const [text, setText] = useState(start)
  /** Names switched off, so they stay off while the sentence grows. */
  const [off, setOff] = useState<string[]>([])
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => field.current?.focus(), [])

  const found = spokenHabits(text, today)
  const picked = found.filter((h) => !off.includes(h.name))

  return (
    <Sheet
      title="Just say it"
      action={picked.length > 1 ? `Add ${picked.length}` : 'Add'}
      disabled={!picked.length}
      submit={() => {
        addHabits(picked.map((h) => ({ ...h, id: crypto.randomUUID() })))
        close()
      }}
      close={close}
    >
      <label>
        Tap the mic on your keyboard and talk
        <textarea ref={field} dir="auto" rows={4} maxLength={600} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder="قرآن كل يوم نص ساعة، والجيم 3 مرات في الأسبوع" />
      </label>
      {found.length > 0 ? (
        <>
          <HabitChecklist
            habits={found}
            picked={picked.map((h) => h.id)}
            onChange={(ids) => setOff(found.filter((h) => !ids.includes(h.id)).map((h) => h.name))}
          />
          <p className="hint">Not quite right? Fix the sentence, or edit the habit after adding it.</p>
        </>
      ) : (
        <p className="hint">Say what, how often, and how long. Arabic or English, one habit or a few.</p>
      )}
    </Sheet>
  )
}
