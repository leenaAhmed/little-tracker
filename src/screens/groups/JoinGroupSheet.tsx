import { useEffect, useState } from 'react'
import { Sheet } from '../../components/Sheet'
import { joinGroup, previewGroup } from '../../data/groups'
import { inviteCode } from '../../data/invite'
import { myName, rememberMyName } from '../../data/myName'
import { isDemo } from '../../data/store'
import { explain } from './errors'

type Preview = Awaited<ReturnType<typeof previewGroup>>

const find = async (code: string): Promise<Preview> => {
  const group = await previewGroup(code)
  if (!group) throw new Error('no_group')
  return group
}

/** Asks for a code, unless an invite link brought one, then shows what joining means. */
export function JoinGroupSheet({ close, done }: { close: () => void; done: (id: string) => void }) {
  const [code, setCode] = useState(inviteCode() ?? '')
  const [name, setName] = useState(myName())
  const [found, setFound] = useState<Preview>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    const invited = inviteCode()
    if (invited) find(invited).then(setFound, (e) => setProblem(explain(e)))
  }, [])

  const submit = async () => {
    if (isDemo) return setProblem('This is sample data. Sign in to join a real group.')
    setBusy(true)
    setProblem('')
    try {
      if (found) {
        rememberMyName(name.trim())
        // Closes this sheet, so nothing is left to reset.
        return done(await joinGroup(code, name.trim()))
      }
      setFound(await find(code))
    } catch (e) {
      setProblem(explain(e))
    }
    setBusy(false)
  }

  return (
    <Sheet title="Join a group" action={found ? 'Join' : 'Next'} disabled={busy || !code.trim() || (!!found && !name.trim())} submit={submit} close={close}>
      {problem && <p className="problem" role="alert">{problem}</p>}
      {found ? (
        <>
          <div>
            <h2 dir="auto">{found.name}</h2>
            <p className="hint" dir="auto">With {found.members.join(', ')}</p>
          </div>
          <div>
            <p>These habits join your list, and the group sees when you do them:</p>
            <p dir="auto"><b>{found.habits.join(', ') || 'None yet'}</b></p>
          </div>
          <label>Your name in the group<input dir="auto" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} required /></label>
        </>
      ) : (
        <label>Group code<input className="code-input" autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} placeholder="8 letters and numbers" required /></label>
      )}
    </Sheet>
  )
}
