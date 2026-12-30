import { useState } from 'react'
import { HabitChecklist } from '../../components/HabitChecklist'
import { Sheet } from '../../components/Sheet'
import { createGroup } from '../../data/groups'
import { myName, rememberMyName } from '../../data/myName'
import { isDemo, useLittle } from '../../data/store'
import type { Day } from '../../domain/types'
import { explain } from './errors'
import { shareable } from './shareable'

export function CreateGroupSheet({ today, close, done }: { today: Day; close: () => void; done: (id: string) => void }) {
  const { data } = useLittle()
  const [groupName, setGroupName] = useState('')
  const [name, setName] = useState(myName())
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const list = shareable(data.habits, today)

  const submit = async () => {
    if (isDemo) return setProblem('This is sample data. Sign in to create a real group.')
    setBusy(true)
    setProblem('')
    try {
      rememberMyName(name.trim())
      done(await createGroup(groupName.trim(), name.trim(), list.filter((h) => picked.includes(h.id))))
    } catch (e) {
      setProblem(explain(e))
      setBusy(false)
    }
  }

  return (
    <Sheet title="New group" action="Create" disabled={busy || !groupName.trim() || !name.trim() || !picked.length || picked.length > 10} submit={submit} close={close}>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <label>Group name<input dir="auto" value={groupName} onChange={(e) => setGroupName(e.target.value)} maxLength={40} placeholder="Family" required /></label>
      <label>Your name in the group<input dir="auto" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} required /></label>
      <fieldset>
        <legend>Habits to share</legend>
        <p className="hint before">You choose what the group does together. Only these are visible to them.</p>
        <HabitChecklist habits={list} picked={picked} onChange={setPicked} />
      </fieldset>
    </Sheet>
  )
}
