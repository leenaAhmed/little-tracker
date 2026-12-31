import { Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { HabitChecklist } from '../../components/HabitChecklist'
import { Sheet } from '../../components/Sheet'
import { addHabits } from '../../data/actions'
import { canListen, listen, rememberLanguage, spokenLanguage, type Problem, type SpokenLanguage } from '../../data/listen'
import { spokenHabits } from '../../domain/spoken'
import type { Day } from '../../domain/types'

interface Props {
  today: Day
  /** What was already typed as a name. */
  start: string
  close: () => void
}

const LANGUAGES: { id: SpokenLanguage; label: string }[] = [
  { id: 'ar', label: 'عربي' },
  { id: 'en', label: 'English' },
]
const PROBLEMS: Record<Problem, string> = {
  blocked: 'The microphone is blocked. Allow it in your phone settings, or use the mic on your keyboard.',
  nothing: "I didn't hear anything. Try again, or tap the box and use the mic on your keyboard.",
  failed: "Listening didn't work. Tap the box and use the mic on your keyboard.",
}

/** Habits from a sentence. Listens as soon as it opens; the keyboard and its own microphone work too. */
export function SpeakSheet({ today, start, close }: Props) {
  const [text, setText] = useState(start)
  const [language, setLanguage] = useState(spokenLanguage)
  const [listening, setListening] = useState(canListen)
  const [problem, setProblem] = useState<Problem>()
  /** Names switched off, so they stay off while the sentence grows. */
  const [off, setOff] = useState<string[]>([])
  const field = useRef<HTMLTextAreaElement>(null)
  const session = useRef<ReturnType<typeof listen>>(undefined)

  /** Adds to what is already there. */
  const hear = (before: string, l: SpokenLanguage) => {
    session.current?.cancel()
    session.current = listen(
      l,
      (heard) => setText([before.trim(), heard].filter(Boolean).join(' ')),
      (p) => {
        setListening(false)
        setProblem(p)
      },
    )
  }
  const talk = (l = language) => {
    setListening(true)
    setProblem(undefined)
    hear(text, l)
  }

  // Runs within the tap that opened the sheet, which phones ask for.
  useEffect(() => {
    if (canListen()) hear(start, spokenLanguage())
    else field.current?.focus()
    return () => session.current?.cancel()
    // Only on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
      {canListen() && (
        <div className="listen">
          <button type="button" className={listening ? 'mic on' : 'mic'} aria-label={listening ? 'Stop listening' : 'Talk'} onClick={() => (listening ? session.current?.stop() : talk())}>
            {listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
          </button>
          <b aria-live="polite">{listening ? 'Listening… tap when you’re done' : text ? 'Tap to say more' : 'Tap to talk'}</b>
          <div className="segments two" role="group" aria-label="Language">
            {LANGUAGES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={language === id}
                onClick={() => {
                  rememberLanguage(id)
                  setLanguage(id)
                  if (listening) talk(id)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {problem && <p className="hint" role="alert">{PROBLEMS[problem]}</p>}
      <label>
        {canListen() ? 'What I heard' : 'Tap the mic on your keyboard and talk'}
        <textarea
          ref={field}
          dir="auto"
          rows={3}
          maxLength={600}
          autoComplete="off"
          value={text}
          onFocus={() => {
            // Typing, or the keyboard's own mic, takes over.
            session.current?.cancel()
            setListening(false)
          }}
          onChange={(e) => setText(e.target.value)}
          placeholder="قرآن كل يوم نص ساعة، والجيم 3 مرات في الأسبوع"
        />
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
        <p className="hint">Say what, how often, and how long. One habit or a few.</p>
      )}
    </Sheet>
  )
}
