import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { leaveGroup, shareHabits, unshareHabit } from '../../data/groups'
import { inviteLink } from '../../data/invite'
import { nudge } from '../../data/push'
import { isDemo } from '../../data/store'
import { addDays, weekStart } from '../../domain/dates'
import { standings, weekTotal, type Group, type Standing } from '../../domain/groups'
import type { Day } from '../../domain/types'
import { explain } from './errors'
import { SharedHabits } from './SharedHabits'
import { ShareHabitsSheet } from './ShareHabitsSheet'
import { Standings } from './Standings'

export function GroupPage({ group, me, today, back }: { group: Group; me: string; today: Day; back: () => void }) {
  const [note, setNote] = useState('')
  const [managing, setManaging] = useState(false)
  const [adding, setAdding] = useState(false)
  const [confirm, setConfirm] = useState<{ text: string; action: string; run: () => Promise<void> } | null>(null)
  const isOwner = group.owner === me
  const board = standings(group, weekStart(today), today)
  const last = standings(group, addDays(weekStart(today), -7), today).filter((s) => s.rank === 1 && s.steps > 0)
  const total = weekTotal(group)
  const link = inviteLink(group.code)

  const attempt = async (work: () => Promise<string | void>) => {
    setNote('')
    if (isDemo) return setNote('This is a sample group, so nothing is sent or changed.')
    try {
      setNote((await work()) ?? '')
    } catch (e) {
      setNote(explain(e))
    }
  }

  const invite = () => attempt(async () => {
    const text = `Join "${group.name}" on Little. Group code: ${group.code}`
    if (!navigator.share) {
      await navigator.clipboard.writeText(`${text}\n${link}`)
      return 'Invite copied. Paste it to your friends.'
    }
    // Closing the share menu isn't a problem to report.
    await navigator.share({ text, url: link }).catch((e) => { if (e.name !== 'AbortError') throw e })
  })

  const push = (s: Standing) => attempt(async () => {
    const result = await nudge(s.id, group.id, s.leftToday === 0)
    return result === 'sent' ? `Sent to ${s.name}.` : result === 'already' ? `You already sent ${s.name} one today.` : `${s.name} hasn't turned on reminders yet.`
  })

  return (
    <>
      <header className="bar-top">
        <button className="link" onClick={back}><Icon name="left" />Groups</button>
        <button className="link" onClick={() => setManaging(!managing)}>{managing ? 'Done' : 'Manage'}</button>
      </header>
      <header className="top split">
        <div>
          <h1 dir="auto">{group.name}</h1>
          {last.length > 0 && <p>Last week: {last.map((s) => (s.id === me ? 'you' : s.name)).join(' and ')} came first</p>}
        </div>
        <button className="primary" onClick={invite}><Icon name="plus" /> Invite</button>
      </header>
      {note && <p className="problem calm" role="status">{note}</p>}

      <section>
        <div className="section-head"><h2>This week</h2><small>{total} steps to reach</small></div>
        <Standings
          board={board}
          me={me}
          total={total}
          action={(s) =>
            managing && isOwner ? (
              <button className="pill" aria-label={`Remove ${s.name}`} onClick={() => setConfirm({ text: `Remove ${s.name} from this group?`, action: 'Remove', run: () => leaveGroup(group.id, s.id) })}>Remove</button>
            ) : (
              <button className="pill" aria-label={`${s.leftToday ? 'Nudge' : 'Cheer'} ${s.name}`} onClick={() => push(s)}>{s.leftToday ? 'Nudge' : 'Cheer'}</button>
            )
          }
        />
        {group.members.length === 1 && <p className="hint after">It's just you so far. Invite someone to get going.</p>}
      </section>

      <section>
        <div className="section-head"><h2>Shared habits</h2><small>Done today</small></div>
        <SharedHabits
          habits={group.habits}
          board={board}
          me={me}
          action={managing && isOwner ? (h) => (
            <button className="pill" aria-label={`Stop sharing ${h.name}`} onClick={() => setConfirm({ text: `Stop sharing ${h.name}? Everyone keeps it in their own list.`, action: 'Stop sharing', run: () => unshareHabit(h.id) })}>Stop</button>
          ) : undefined}
        />
        <p className="hint after">Check these off from Today. The group sees only these habits, never your notes or anything else.</p>
      </section>

      {confirm && (
        <section className="panel confirm" role="alert">
          <p>{confirm.text}</p>
          <button className="soft" onClick={() => setConfirm(null)}>Cancel</button>
          <button className="soft danger" onClick={() => { attempt(confirm.run); setConfirm(null) }}>{confirm.action}</button>
        </section>
      )}

      {managing && (
        <section className="panel stack">
          <h2>Group code</h2>
          <p className="code">{group.code}</p>
          <p className="hint">Anyone with this code can join.</p>
          {isOwner && <button className="soft" onClick={() => setAdding(true)}>Share more habits</button>}
          <button className="soft" onClick={() => setConfirm({ text: 'Leave this group? Your habits stay with you.', action: 'Leave', run: () => leaveGroup(group.id) })}>Leave group</button>
        </section>
      )}
      {adding && (
        <ShareHabitsSheet
          today={today}
          taken={group.habits.flatMap((h) => [h.key, h.mine ?? ''])}
          close={() => setAdding(false)}
          submit={async (habits) => {
            await attempt(() => shareHabits(group.id, habits))
            setAdding(false)
          }}
        />
      )}
    </>
  )
}
