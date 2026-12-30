import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon'
import { cloud } from '../data/cloud'
import { signOut, sync } from '../data/little'
import { DEFAULTS, isPushOn, loadReminders, pushSupported, saveReminders, sendTest, turnOffPush, turnOnPush, type Reminders } from '../data/push'
import { useLittle } from '../data/useLittle'

export function Settings({ back }: { back: () => void }) {
  const { user, status, pending } = useLittle()
  const [problem, setProblem] = useState('')
  const [leaving, setLeaving] = useState(false)
  const waiting = Object.keys(pending.habits).length + Object.keys(pending.days).length > 0

  const leave = async () => {
    setLeaving(true)
    setProblem('')
    try {
      await turnOffPush()
      if (!(await signOut())) setProblem("Some steps aren't saved to your account yet. Connect to the internet and try again.")
    } catch {
      setProblem("Couldn't sign out. Connect to the internet and try again.")
    }
    setLeaving(false)
  }

  return (
    <>
      <header className="top back">
        <button className="round" aria-label="Back" onClick={back}><Icon name="left" /></button>
        <h1>Settings</h1>
      </header>
      {user ? (
        <>
          <PushSettings userId={user.id} />
          <section className="panel stack">
            <h2>Account</h2>
            <p>{user.email}</p>
            <p className="hint">
              {status === 'syncing' ? 'Saving…' : status === 'offline' ? "Can't reach your account. Your steps are safe on this phone." : waiting ? 'Saving soon…' : 'Everything is saved to your account.'}
            </p>
            {status === 'offline' && <button className="soft" onClick={() => sync()}>Try again</button>}
            <button className="soft" disabled={leaving} onClick={leave}>{leaving ? 'Signing out…' : 'Sign out'}</button>
            {problem && <p className="problem" role="alert">{problem}</p>}
          </section>
        </>
      ) : (
        <SignIn />
      )}
    </>
  )
}

const ERRORS: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match.',
  email_not_confirmed: 'Open the link we emailed you, then sign in here.',
  user_already_exists: 'You already have an account. Sign in instead.',
  weak_password: 'Choose a longer password.',
  email_address_invalid: 'Check the email address.',
  over_email_send_rate_limit: 'Too many emails sent. Try again in an hour.',
  signup_disabled: 'New accounts are closed.',
}

function SignIn() {
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setNote('')
    const { data, error } = creating
      ? await cloud.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split(/[?#]/)[0] } })
      : await cloud.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setNote(ERRORS[error.code ?? ''] ?? "Couldn't connect. Check your internet and try again.")
    else if (!data.session) {
      setCreating(false)
      setNote('Open the link we emailed you, then sign in here.')
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <div>
        <h2>{creating ? 'Create your account' : 'Sign in'}</h2>
        <p className="hint">Keeps your steps safe if you change phones, and turns on reminders.</p>
      </div>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete={creating ? 'new-password' : 'current-password'} minLength={creating ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {note && <p className="problem" role="alert">{note}</p>}
      <button className="primary wide" disabled={busy}>{creating ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="link center" onClick={() => { setCreating(!creating); setNote('') }}>
        {creating ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  )
}

function PushSettings({ userId }: { userId: string }) {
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
          <button
            className="primary wide"
            disabled={busy}
            onClick={() => attempt(async () => {
              const result = await turnOnPush(userId, times)
              setOn(result === 'on')
              return result === 'on' ? '' : 'Notifications are blocked. Allow them for Little in your phone settings.'
            })}
          >
            Turn on reminders
          </button>
        </>
      )}
      {on && (
        <>
          <TimeRow label="Stop scrolling nudge" hint="One habit you haven't done" value={times.nudge_at} fallback="18:00" onChange={(nudge_at) => change({ ...times, nudge_at })} />
          <TimeRow label="Night reminder" hint="Everything left today" value={times.night_at} fallback="21:00" onChange={(night_at) => change({ ...times, night_at })} />
          <p className="hint">Nothing is sent when you're done. Set a time for one habit from the Habits tab.</p>
          <button className="soft" disabled={busy} onClick={() => attempt(async () => ((await sendTest()) ? 'Sent. It should show up in a few seconds.' : "It couldn't be sent. Turn reminders off and on again."))}>Send me a test</button>
          <button className="soft" disabled={busy} onClick={() => attempt(async () => { await turnOffPush(); setOn(false); return '' })}>Turn off on this phone</button>
        </>
      )}
      {note && <p className="problem" role="alert">{note}</p>}
    </section>
  )
}

export function TimeRow({ label, hint, value, fallback, onChange }: { label: string; hint?: string; value: string | null; fallback: string; onChange: (v: string | null) => void }) {
  return (
    <div className="time-row">
      <label className="switch">
        <input type="checkbox" role="switch" checked={!!value} onChange={(e) => onChange(e.target.checked ? fallback : null)} />
        <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      </label>
      {value && <input type="time" aria-label={`${label} time`} value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />}
    </div>
  )
}
