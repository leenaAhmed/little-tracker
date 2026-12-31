import { useLittle } from '../../data/store'
import { PushSettings } from './PushSettings'
import type { OpenSignIn } from './SignIn'

/** Opened from the bell in Today. */
export function Reminders({ openSignIn }: { openSignIn: OpenSignIn }) {
  const { user } = useLittle()
  if (user) return <PushSettings userId={user.id} />
  return (
    <section className="panel stack">
      <p>A little push, in Egyptian, when you still have steps left. Reminders need a free account.</p>
      <button className="primary wide" onClick={() => openSignIn('new')}>Create account</button>
      <button className="link center" onClick={() => openSignIn('existing')}>I already have an account</button>
    </section>
  )
}
