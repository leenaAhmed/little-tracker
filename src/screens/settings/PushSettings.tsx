import { useEffect, useState } from 'react'
import { Switch } from '../../components/Switch'
import { TimeRow } from '../../components/TimeRow'
import { DEFAULTS, isPushOn, loadReminders, pushSupported, saveReminders, sendTest, turnOffPush, turnOnPush, type Reminders } from '../../data/push'

/** How the messages address the reader. */
const VoiceChoice = ({ value, onChange }: { value: Reminders['voice']; onChange: (v: 'f' | 'm') => void }) => (
  <fieldset>
    <legend>Messages talk to</legend>
    <div className="segments two">
      <button type="button" aria-pressed={value === 'f'} onClick={() => onChange('f')}>A girl · <span lang="ar">قومي</span></button>
      <button type="button" aria-pressed={value === 'm'} onClick={() => onChange('m')}>A boy · <span lang="ar">قوم</span></button>
    </div>
  </fieldset>
)

export function PushSettings({ userId }: { userId: string }) {
  const [on, setOn] = useState<boolean | null>(null)
  const [times, setTimes] = useState<Reminders>(DEFAULTS)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    isPushOn().then(setOn)
    loadReminders().then(setTimes, () => setNote("Couldn't load your reminder times. Check your internet."))
  }, [userId])

  const attempt = async (work: () => Promise<string>) => {
    setBusy(true)
    setNote('')
    try {
      setNote(await work())
    } catch (e) {
      console.warn(e)
      setNote("That didn't work. Check your internet and try again.")
    }
    setBusy(false)
  }

  const change = (next: Reminders) => {
    const before = times
    setTimes(next)
    saveReminders(userId, next).then(() => setNote(''), () => {
      setTimes(before)
      setNote("Couldn't save that time. Check your internet.")
    })
  }

  if (!pushSupported()) {
    return (
      <section className="panel stack">
        <h2>Reminders</h2>
        <p>On iPhone, reminders work from the Home Screen. In Safari, tap Share, then Add to Home Screen, and open Little from there.</p>
      </section>
    )
  }

  return (
    <section className="panel stack">
      <h2>Reminders</h2>
      {on === false && (
        <>
          <p>A little push, in Egyptian, when you still have steps left.</p>
          <VoiceChoice value={times.voice} onChange={(voice) => setTimes({ ...times, voice })} />
          <button
            className="primary wide"
            disabled={busy || !times.voice}
            onClick={() => attempt(async () => {
              const result = await turnOnPush(userId, times)
              setOn(result === 'on')
              return result === 'on' ? '' : 'Notifications are blocked. Allow them for Little in your phone settings.'
            })}
          >
            {times.voice ? 'Turn on reminders' : 'Choose one to turn on reminders'}
          </button>
        </>
      )}
      {on && (
        <>
          <TimeRow label="Stop scrolling nudge" hint="One habit you haven't done" value={times.nudge_at} fallback="18:00" onChange={(nudge_at) => change({ ...times, nudge_at })} />
          <TimeRow label="Night reminder" hint="Everything left today" value={times.night_at} fallback="21:00" onChange={(night_at) => change({ ...times, night_at })} />
          <Switch label="Daily check-in" hint="A surprise hello if you haven't started yet" checked={times.checkin} onChange={(checkin) => change({ ...times, checkin })} />
          <VoiceChoice value={times.voice} onChange={(voice) => change({ ...times, voice })} />
          <p className="hint">Nothing is sent when you're done. Set a time for one habit from the Habits tab.</p>
          <button className="soft" disabled={busy} onClick={() => attempt(async () => ((await sendTest()) ? 'Sent. It should show up in a few seconds.' : "It couldn't be sent. Turn reminders off and on again."))}>Send me a test</button>
          <button className="soft" disabled={busy} onClick={() => attempt(async () => { await turnOffPush(); setOn(false); return '' })}>Turn off on this phone</button>
        </>
      )}
      {note && <p className="problem" role="alert">{note}</p>}
    </section>
  )
}
