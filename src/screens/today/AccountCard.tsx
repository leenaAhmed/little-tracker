import { useState } from 'react'
import { dismissedDays, dismissOn } from '../../data/dismissed'
import { useLittle } from '../../data/store'
import { accountPrompt } from '../../domain/accountPrompt'
import type { Day } from '../../domain/types'
import type { OpenSignIn } from '../profile/SignIn'

const TEXT = {
  keep: {
    title: 'Good start! Keep it safe',
    body: 'Your progress is only on this phone. With a free account you won’t lose it, and you can do habits together with friends and family.',
  },
  friends: {
    title: 'You’re keeping it up. Bring a friend?',
    body: 'Start a group with friends or family and cheer each other on. All you need is a free account, and it keeps your progress safe too.',
  },
}

/** For people without an account. Never in the way: a card now and then, otherwise just a link. */
export function AccountCard({ today, openSignIn }: { today: Day; openSignIn: OpenSignIn }) {
  const { data, user, owner } = useLittle()
  const [dismissed, setDismissed] = useState(dismissedDays)
  if (user) return null

  // An owner means there is an account already, only signed out or still loading.
  const prompt = owner ? null : accountPrompt(data.logs, dismissed)
  if (!prompt) return <button className="link" onClick={() => openSignIn('existing')}>Sign in to save your steps and get reminders</button>

  const { title, body } = TEXT[prompt]
  return (
    <section className="account-card">
      <h2>{title}</h2>
      <p>{body}</p>
      <div>
        <button className="primary" onClick={() => openSignIn('new')}>Create account</button>
        <button className="link" onClick={() => { dismissOn(today); setDismissed(dismissedDays()) }}>Not now</button>
      </div>
    </section>
  )
}
