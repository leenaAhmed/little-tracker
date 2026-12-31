import { useState, type FormEvent } from 'react'
import { cloud } from '../../data/cloud'

/** Opens this page, for someone who has an account or wants a new one. */
export type OpenSignIn = (how: 'existing' | 'new') => void

const ERRORS: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match.',
  email_not_confirmed: 'Open the link we emailed you, then sign in here.',
  user_already_exists: 'You already have an account. Sign in instead.',
  weak_password: 'Choose a longer password.',
  email_address_invalid: 'Check the email address.',
  over_email_send_rate_limit: 'Too many emails sent. Try again in an hour.',
  signup_disabled: 'New accounts are closed.',
}

export function SignIn({ startCreating = false, done }: { startCreating?: boolean; done: () => void }) {
  const [creating, setCreating] = useState(startCreating)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const submit = async (e: FormEvent) => {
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
    } else done()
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
