import { useState } from 'react'
import { UserRound } from 'lucide-react'
import { Icon } from '../../components/Icon'
import { Face } from '../../components/Face'
import { myName, rememberMyName } from '../../data/myName'
import { turnOffPush } from '../../data/push'
import { useLittle } from '../../data/store'
import { signOut, sync } from '../../data/sync'
import { addMonths, monthStart } from '../../domain/dates'
import { allTime } from '../../domain/summary'
import type { Day } from '../../domain/types'
import { ShareSheet } from '../share/ShareSheet'
import { PushSettings } from './PushSettings'
import { SignIn } from './SignIn'

interface Props {
  today: Day
  /** Came here only to sign in, or to make an account. */
  signIn?: 'existing' | 'new'
  back: () => void
  signedIn: () => void
}

export function Profile({ today, signIn, back, signedIn }: Props) {
  const { data, user, status, pending } = useLittle()
  const [name, setName] = useState(myName)
  const [sharing, setSharing] = useState(false)
  const [problem, setProblem] = useState('')
  const [leaving, setLeaving] = useState(false)
  const waiting = Object.keys(pending.habits).length + Object.keys(pending.days).length > 0

  const sums = allTime(data, today)
  const steps = (month: Day) => Object.entries(data.logs).some(([d, ids]) => monthStart(d) === month && ids.length > 0)
  // In the first days of a month, the one that just ended is the one to show.
  const now = monthStart(today)
  const ended = addMonths(now, -1)
  const month = (Number(today.slice(8)) <= 3 || !steps(now)) && steps(ended) ? ended : now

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
        <h1>{signIn && !user ? 'Account' : 'Profile'}</h1>
      </header>
      {!(signIn && !user) && data.habits.length > 0 && (
        <section className="panel stack">
          <div className="me-row">
            {name.trim() ? <Face name={name.trim()} me /> : <span className="face me" aria-hidden="true"><UserRound /></span>}
            <label>Your name<input dir="auto" autoComplete="given-name" value={name} maxLength={24} placeholder="What should we call you?" onChange={(e) => { setName(e.target.value); rememberMyName(e.target.value.trim()) }} /></label>
          </div>
          <div className="sums">
            <div><b>{sums.steps.toLocaleString('en')}</b><small>{sums.steps === 1 ? 'small step' : 'small steps'}</small></div>
            <div><b>{sums.activeDays}</b><small>{sums.activeDays === 1 ? 'active day' : 'active days'}</small></div>
            <div><b>{sums.streak}</b><small>best streak</small></div>
          </div>
          {steps(month) && <button className="primary wide" onClick={() => setSharing(true)}>Share my month</button>}
        </section>
      )}
      {sharing && <ShareSheet month={month} today={today} close={() => setSharing(false)} />}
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
        <SignIn startCreating={signIn === 'new'} done={signedIn} />
      )}
    </>
  )
}
