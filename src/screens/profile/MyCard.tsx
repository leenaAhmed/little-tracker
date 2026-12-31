import { Pencil, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Face } from '../../components/Face'
import { myName, rememberMyName } from '../../data/myName'

/** Who this is: a face, the name, and how far they have come. Tapping the face or the name edits the name. */
export function MyCard({ steps }: { steps: number }) {
  const [name, setName] = useState(myName)
  const shown = name.trim()

  return (
    <section className="my-card">
      <div className="hills" aria-hidden="true"><i /><i /><i /></div>
      <label>
        <span className="portrait">
          {/* A new first letter pops in. */}
          {shown ? <Face key={[...shown][0]} name={shown} me /> : <span className="face me" aria-hidden="true"><UserRound /></span>}
          <span className="edit" aria-hidden="true"><Pencil /></span>
        </span>
        <input
          aria-label="Your name"
          dir="auto"
          autoComplete="given-name"
          enterKeyHint="done"
          value={name}
          maxLength={24}
          placeholder="What's your name?"
          onChange={(e) => { setName(e.target.value); rememberMyName(e.target.value.trim()) }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>
      <p>{steps === 0 ? 'Your first small step is waiting' : `${steps.toLocaleString('en')} small ${steps === 1 ? 'step' : 'steps'} so far`}</p>
    </section>
  )
}
