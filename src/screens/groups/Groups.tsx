import { useEffect, useState } from 'react'
import { Icon } from '../../components/Icon'
import { loadGroups, useGroups } from '../../data/groups'
import { clearInvite, inviteCode } from '../../data/invite'
import { useLittle } from '../../data/store'
import { weekStart } from '../../domain/dates'
import { standings, weekTotal } from '../../domain/groups'
import type { Day } from '../../domain/types'
import { CreateGroupSheet } from './CreateGroupSheet'
import { Face } from '../../components/Face'
import { GroupPage } from './GroupPage'
import { JoinGroupSheet } from './JoinGroupSheet'

interface Props {
  today: Day
  openSignIn: () => void
  /** For someone new, who has no tab bar yet: goes to their own first steps. */
  skipInvite?: () => void
}

export function Groups({ today, openSignIn, skipInvite }: Props) {
  const { user } = useLittle()
  const { groups, failed } = useGroups()
  const [openId, setOpenId] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'create' | 'join' | null>(inviteCode() ? 'join' : null)
  const open = groups?.find((g) => g.id === openId)

  useEffect(() => {
    loadGroups()
    const again = () => document.visibilityState === 'visible' && loadGroups()
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [])

  if (!user) {
    return (
      <div className="first">
        <div className="growing" aria-hidden="true"><i /><i /><i /></div>
        <h1>{inviteCode() ? "You're invited to a group" : 'Better together'}</h1>
        <p>{inviteCode() ? 'Sign in or create an account to join it.' : 'Share a few habits with friends or family and cheer each other on.'}</p>
        <button className="primary" onClick={openSignIn}>Sign in</button>
        {skipInvite && <button className="link center" onClick={skipInvite}>Start on my own</button>}
      </div>
    )
  }

  const sheets = (
    <>
      {sheet === 'create' && <CreateGroupSheet today={today} close={() => setSheet(null)} done={(id) => { setSheet(null); setOpenId(id) }} />}
      {sheet === 'join' && <JoinGroupSheet close={() => { clearInvite(); setSheet(null); skipInvite?.() }} done={(id) => { clearInvite(); setSheet(null); setOpenId(id) }} />}
    </>
  )

  if (open) return <GroupPage group={open} me={user.id} today={today} back={() => setOpenId(null)} />

  if (!groups?.length) {
    return (
      <div className="first">
        <div className="growing" aria-hidden="true"><i /><i /><i /></div>
        <h1>{groups ? 'Better together' : failed ? "Couldn't load your groups" : 'Getting your groups…'}</h1>
        {groups && <p>Share a few habits with friends or family and see who keeps up this week. Everything else stays private.</p>}
        {groups && <button className="primary" onClick={() => setSheet('create')}>Create a group</button>}
        {groups && <button className="soft" onClick={() => setSheet('join')}>Join with a code</button>}
        {!groups && failed && <button className="soft" onClick={loadGroups}>Try again</button>}
        {sheets}
      </div>
    )
  }

  return (
    <>
      <header className="top split">
        <h1>Groups</h1>
        <button className="primary" onClick={() => setSheet('create')}><Icon name="plus" /> New group</button>
      </header>
      <ul className="cards">
        {groups.map((g) => {
          const mine = standings(g, weekStart(today), today).find((s) => s.id === user.id)
          return (
            <li key={g.id}>
              <button className="group-card" onClick={() => setOpenId(g.id)}>
                <span className="faces">{g.members.slice(0, 3).map((m) => <Face key={m.id} name={m.name} me={m.id === user.id} />)}</span>
                <span className="text">
                  <b dir="auto">{g.name}</b>
                  <small>{g.members.length} {g.members.length === 1 ? 'person' : 'people'} · you have {mine?.steps ?? 0} of {weekTotal(g)} steps</small>
                </span>
                <Icon name="right" />
              </button>
            </li>
          )
        })}
      </ul>
      <button className="soft" onClick={() => setSheet('join')}>Join with a code</button>
      {sheets}
    </>
  )
}
