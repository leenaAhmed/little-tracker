import { useEffect, useState } from 'react'
import { saidNoToReminders, sayNoToReminders } from '../../data/dismissed'
import { isPushOn, loadReminders, pushSupported, turnOnPush, type Reminders } from '../../data/push'
import { useLittle } from '../../data/store'

/**
 * Reminders are meant to be on for everyone with an account, but phones only allow them after a tap.
 * So the one question they need, girl or boy, is also the tap that turns everything on.
 */
export function RemindersCard() {
  const { user } = useLittle()
  const userId = user?.id
  const [saved, setSaved] = useState<Reminders | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    if (!userId || saidNoToReminders() || !pushSupported() || Notification.permission === 'denied') return
    let gone = false
    // Offline: offer it next time.
    isPushOn().then((on) => (on ? null : loadReminders())).then((r) => { if (!gone) setSaved(r) }, () => {})
    return () => { gone = true }
  }, [userId])

  if (!userId || !saved) return null

  const turnOn = async (voice: Reminders['voice']) => {
    setBusy(true)
    setProblem('')
    try {
      if ((await turnOnPush(userId, { ...saved, voice })) === 'on') setSaved(null)
      else setProblem('Notifications are blocked. Allow them for Little in your phone settings.')
    } catch (e) {
      console.warn(e)
      setProblem("That didn't work. Check your internet and try again.")
    }
    setBusy(false)
  }

  return (
    <section className="account-card">
      <h2>Your reminders are ready</h2>
      <p>{saved.voice ? 'One tap and they’re on for this phone.' : 'Pick one and they’re on. I am a:'}</p>
      <div>
        {saved.voice ? (
          <button className="primary" disabled={busy} onClick={() => turnOn(saved.voice)}>Turn on</button>
        ) : (
          <>
            <button className="primary" disabled={busy} onClick={() => turnOn('f')}>Girl</button>
            <button className="primary" disabled={busy} onClick={() => turnOn('m')}>Boy</button>
          </>
        )}
        <button className="link" onClick={() => { sayNoToReminders(); setSaved(null) }}>Not now</button>
      </div>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </section>
  )
}
