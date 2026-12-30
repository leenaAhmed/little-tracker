import { useEffect, useState } from 'react'
import { goalText, percent } from '../components/format'
import { HabitChecklist } from '../components/HabitChecklist'
import { Glyph } from '../components/HabitIcon'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { canShare, clearInvite, createGroup, inviteCode, joinGroup, leaveGroup, loadGroups, previewGroup, shareHabits, unshareHabit, useGroups } from '../data/groups'
import { isDemo } from '../data/little'
import { nudge } from '../data/push'
import { useLittle } from '../data/useLittle'
import { addDays, weekStart } from '../domain/dates'
import { sharedGoal, standings, weekTotal, type Group, type Standing } from '../domain/groups'
import { habitIdeas, isPaused } from '../domain/habits'
import type { Day } from '../domain/types'

const OFFLINE = "That didn't work. Check your internet and try again."
const ERRORS: Record<string, string> = {
  no_group: 'No group has that code.',
  group_full: 'This group is full.',
  too_many_groups: 'You can be in up to 10 groups.',
  too_many_habits: 'A group can share up to 10 habits.',
}
const explain = (e: unknown) => ERRORS[(e as { message?: string })?.message ?? ''] ?? OFFLINE

const NAME = 'little:my-name'
const Face = ({ name, me }: { name: string; me?: boolean }) => <span className={`face${me ? ' me' : ''}`} aria-hidden="true">{[...name][0]?.toUpperCase()}</span>

export function Groups({ today, openSettings }: { today: Day; openSettings: () => void }) {
  const { user } = useLittle()
  const { groups, failed } = useGroups()
  const [openId, setOpenId] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'create' | 'join' | null>(null)
  const open = groups?.find((g) => g.id === openId)

  useEffect(() => {
    loadGroups()
    const again = () => document.visibilityState === 'visible' && loadGroups()
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [])
  useEffect(() => {
    if (user && inviteCode()) setSheet('join')
  }, [user])

  if (!user) {
    return (
      <div className="first">
        <div className="growing" aria-hidden="true"><i /><i /><i /></div>
        <h1>{inviteCode() ? "You're invited to a group" : 'Better together'}</h1>
        <p>{inviteCode() ? 'Sign in or create an account to join it.' : 'Share a few habits with friends or family and cheer each other on.'}</p>
        <button className="primary" onClick={openSettings}>Sign in</button>
      </div>
    )
  }

  const sheets = (
    <>
      {sheet === 'create' && <CreateSheet today={today} close={() => setSheet(null)} done={(id) => { setSheet(null); setOpenId(id) }} />}
      {sheet === 'join' && <JoinSheet close={() => { clearInvite(); setSheet(null) }} done={(id) => { clearInvite(); setSheet(null); setOpenId(id) }} />}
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

function GroupPage({ group, me, today, back }: { group: Group; me: string; today: Day; back: () => void }) {
  const { data } = useLittle()
  const [note, setNote] = useState('')
  const [managing, setManaging] = useState(false)
  const [adding, setAdding] = useState(false)
  const [confirm, setConfirm] = useState<{ text: string; action: string; run: () => Promise<void> } | null>(null)
  const isOwner = group.owner === me
  const board = standings(group, weekStart(today), today)
  const last = standings(group, addDays(weekStart(today), -7), today).filter((s) => s.rank === 1 && s.steps > 0)
  const total = weekTotal(group)
  const link = `${location.origin}${location.pathname}?join=${group.code}`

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
        <ol className="cards">
          {board.map((s) => (
            <li key={s.id} className={`standing${s.rank === 1 && s.steps ? ' lead' : ''}`}>
              <span className="rank">{s.rank}</span>
              <Face name={s.name} me={s.id === me} />
              <span className="who">
                <b dir="auto">{s.name}{s.id === me && s.name.toLowerCase() !== 'me' ? ' (you)' : ''}</b>
                <span className="bar" role="img" aria-label={`${percent(total ? s.steps / total : null)} of the week`}><i style={{ width: `${total ? (s.steps / total) * 100 : 0}%` }} /></span>
                <small>{s.steps} {s.steps === 1 ? 'step' : 'steps'}</small>
              </span>
              {managing && isOwner && s.id !== me ? (
                <button className="pill" aria-label={`Remove ${s.name}`} onClick={() => setConfirm({ text: `Remove ${s.name} from this group?`, action: 'Remove', run: () => leaveGroup(group.id, s.id) })}>Remove</button>
              ) : (
                s.id !== me && <button className="pill" aria-label={`${s.leftToday ? 'Nudge' : 'Cheer'} ${s.name}`} onClick={() => push(s)}>{s.leftToday ? 'Nudge' : 'Cheer'}</button>
              )}
            </li>
          ))}
        </ol>
        {group.members.length === 1 && <p className="hint after">It's just you so far. Invite someone to get going.</p>}
      </section>

      <section>
        <div className="section-head"><h2>Shared habits</h2><small>Done today</small></div>
        <ul className="cards">
          {group.habits.map((h) => {
            const who = board.filter((s) => s.doneToday.includes(h.id))
            return (
              <li key={h.id} className="shared-row">
                <span className={`tile g-${h.category}`}><Glyph name={h.icon} /></span>
                <span className="text"><b dir="auto">{h.name}</b><small>{goalText(sharedGoal(h))}</small></span>
                {managing && isOwner ? (
                  <button className="pill" aria-label={`Stop sharing ${h.name}`} onClick={() => setConfirm({ text: `Stop sharing ${h.name}? Everyone keeps it in their own list.`, action: 'Stop sharing', run: () => unshareHabit(h.id) })}>Stop</button>
                ) : (
                  <span className="faces" role="img" aria-label={who.length ? `Done today by ${who.map((s) => s.name).join(', ')}` : 'Nobody yet today'}>
                    {who.length ? who.slice(0, 4).map((s) => <Face key={s.id} name={s.name} me={s.id === me} />) : <small>Not yet</small>}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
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
        <PickSheet
          today={today}
          taken={group.habits.flatMap((h) => [h.key, h.mine ?? ''])}
          close={() => setAdding(false)}
          submit={async (ids) => {
            const list = shareable(data.habits, today).filter((h) => ids.includes(h.id))
            await attempt(() => shareHabits(group.id, list))
            setAdding(false)
          }}
        />
      )}
    </>
  )
}

/** My own habits first, then ideas I don't have yet. */
const shareable = (mine: Parameters<typeof canShare>[0][], today: Day) => [
  ...mine.filter((h) => canShare(h) && !isPaused(h)),
  ...habitIdeas(today).filter((i) => canShare(i) && !mine.some((h) => h.id === i.id)),
]

function PickSheet({ today, taken, submit, close }: { today: Day; taken: string[]; submit: (ids: string[]) => Promise<void>; close: () => void }) {
  const { data } = useLittle()
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  return (
    <Sheet title="Share habits" action="Share" disabled={!picked.length || busy} submit={() => { setBusy(true); submit(picked) }} close={close}>
      <HabitChecklist habits={shareable(data.habits, today).filter((h) => !taken.includes(h.id))} picked={picked} onChange={setPicked} />
    </Sheet>
  )
}

function CreateSheet({ today, close, done }: { today: Day; close: () => void; done: (id: string) => void }) {
  const { data } = useLittle()
  const [name, setName] = useState('')
  const [myName, setMyName] = useState(localStorage.getItem(NAME) ?? '')
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const list = shareable(data.habits, today)

  const submit = async () => {
    if (isDemo) return setProblem('This is sample data. Sign in to create a real group.')
    setBusy(true)
    setProblem('')
    try {
      localStorage.setItem(NAME, myName.trim())
      done(await createGroup(name.trim(), myName.trim(), list.filter((h) => picked.includes(h.id))))
    } catch (e) {
      setProblem(explain(e))
      setBusy(false)
    }
  }

  return (
    <Sheet title="New group" action="Create" disabled={busy || !name.trim() || !myName.trim() || !picked.length || picked.length > 10} submit={submit} close={close}>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <label>Group name<input dir="auto" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Family" required /></label>
      <label>Your name in the group<input dir="auto" autoComplete="given-name" value={myName} onChange={(e) => setMyName(e.target.value)} maxLength={24} required /></label>
      <fieldset>
        <legend>Habits to share</legend>
        <p className="hint before">You choose what the group does together. Only these are visible to them.</p>
        <HabitChecklist habits={list} picked={picked} onChange={setPicked} />
      </fieldset>
    </Sheet>
  )
}

function JoinSheet({ close, done }: { close: () => void; done: (id: string) => void }) {
  const [code, setCode] = useState(inviteCode() ?? '')
  const [myName, setMyName] = useState(localStorage.getItem(NAME) ?? '')
  const [found, setFound] = useState<Awaited<ReturnType<typeof previewGroup>>>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const run = async (work: () => Promise<void>) => {
    if (isDemo) return setProblem('This is sample data. Sign in to join a real group.')
    setBusy(true)
    setProblem('')
    try {
      await work()
    } catch (e) {
      setProblem(explain(e))
    }
    setBusy(false)
  }
  const find = () => run(async () => {
    const group = await previewGroup(code)
    setFound(group)
    if (!group) setProblem(ERRORS.no_group)
  })
  useEffect(() => {
    if (code) find()
  }, [])

  const submit = () => {
    if (!found) return find()
    return run(async () => {
      localStorage.setItem(NAME, myName.trim())
      done(await joinGroup(code, myName.trim()))
    })
  }

  return (
    <Sheet title="Join a group" action={found ? 'Join' : 'Next'} disabled={busy || !code.trim() || (!!found && !myName.trim())} submit={submit} close={close}>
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
          <label>Your name in the group<input dir="auto" autoComplete="given-name" value={myName} onChange={(e) => setMyName(e.target.value)} maxLength={24} required /></label>
        </>
      ) : (
        <label>Group code<input className="code-input" autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} placeholder="8 letters and numbers" required /></label>
      )}
    </Sheet>
  )
}
