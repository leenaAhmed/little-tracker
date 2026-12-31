import { useState } from 'react'
import { turnOffPush } from '../../data/push'
import { useLittle } from '../../data/store'
import { signOut, sync } from '../../data/sync'
import type { OpenSignIn } from './SignIn'

export function Account({ openSignIn }: { openSignIn: OpenSignIn }) {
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

  if (!user) {
    return (
      <section className="panel stack">
        <h2>Account</h2>
        <p>Your steps are only on this phone. A free account keeps them safe.</p>
        <button className="primary wide" onClick={() => openSignIn('new')}>Create account</button>
        <button className="link center" onClick={() => openSignIn('existing')}>I already have an account</button>
      </section>
    )
  }
  return (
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
  )
}
