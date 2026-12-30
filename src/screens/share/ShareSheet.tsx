import { useEffect, useRef, useState } from 'react'
import { Sheet } from '../../components/Sheet'
import { Switch } from '../../components/Switch'
import { times } from '../../components/format'
import { myName } from '../../data/myName'
import { useLittle } from '../../data/store'
import { format } from '../../domain/dates'
import { monthSummary } from '../../domain/summary'
import type { Day } from '../../domain/types'
import { drawCard, HEIGHT, loadFonts, MAX_HABITS, WIDTH } from './drawCard'

/** A picture of the month to share. Habits stay private unless picked. */
export function ShareSheet({ month, today, close }: { month: Day; today: Day; close: () => void }) {
  const { data } = useLittle()
  const [summary] = useState(() => monthSummary(data, month, today))
  const name = myName()
  const [withName, setWithName] = useState(!!name)
  const [score, setScore] = useState(summary.ratio !== null)
  const [habits, setHabits] = useState<string[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [problem, setProblem] = useState('')
  const [editing, setEditing] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const title = format(month, { month: 'long' })

  // Made ahead of the tap: phones only open the share menu straight from one.
  useEffect(() => {
    let current = true
    const options = { name: withName ? name : '', score, habits }
    const words = [options.name, ...summary.habits.map((h) => h.habit.name)].join(' ')
    // Without the fonts the card still works in the phone's own.
    loadFonts(words).catch(() => []).then(() => {
      const el = canvas.current
      if (!current || !el) return
      drawCard(el.getContext('2d')!, summary, options)
      el.toBlob((blob) => current && blob && setFile(new File([blob], `little-${month.slice(0, 7)}.png`, { type: 'image/png' })), 'image/png')
    })
    return () => {
      current = false
    }
  }, [summary, month, name, withName, score, habits])

  const canShare = !!file && !!navigator.canShare?.({ files: [file] })

  const submit = async () => {
    if (!file) return
    setProblem('')
    if (!canShare) {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      return
    }
    try {
      await navigator.share({ files: [file] })
    } catch (e) {
      // Closing the menu without choosing is fine.
      if ((e as Error).name !== 'AbortError') setProblem("Couldn't open sharing. Press and hold the picture to save it.")
    }
  }

  const pick = (id: string) => setHabits(habits.includes(id) ? habits.filter((h) => h !== id) : [...habits, id])

  return (
    <Sheet title={title} submit={submit} close={close}>
      <canvas ref={canvas} className="share-card" width={WIDTH} height={HEIGHT} role="img" aria-label={`Your ${title}: ${summary.steps} steps on ${summary.activeDays} days`} />
      {problem && <p className="problem" role="alert">{problem}</p>}
      <button className="primary wide" disabled={!file}>{!file || canShare ? 'Share' : 'Save picture'}</button>
      {!editing && <button type="button" className="link center" onClick={() => setEditing(true)}>Change what shows</button>}
      {editing && (
        <>
          {summary.ratio !== null && <Switch label="Show my score" checked={score} onChange={setScore} />}
          {name && <Switch label="Show my name" checked={withName} onChange={setWithName} />}
          <fieldset>
            <legend>Name some habits</legend>
            <p className="hint">Only the ones you pick appear, up to {MAX_HABITS}.</p>
            <div className="chips share-habits">
              {summary.habits.map(({ habit, times: n }) => {
                const on = habits.includes(habit.id)
                return (
                  <button key={habit.id} type="button" aria-pressed={on} disabled={!on && habits.length >= MAX_HABITS} aria-label={`${habit.name}, ${times(n)}`} onClick={() => pick(habit.id)}>
                    <span dir="auto">{habit.name}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        </>
      )}
    </Sheet>
  )
}
