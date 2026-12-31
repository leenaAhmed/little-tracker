import { Share, Star, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Face } from '../../components/Face'
import { Icon } from '../../components/Icon'
import { myName, rememberMyName } from '../../data/myName'
import { useLittle } from '../../data/store'
import { addMonths, format, monthStart } from '../../domain/dates'
import type { Day } from '../../domain/types'
import { ShareSheet } from '../share/ShareSheet'
import { Account } from './Account'
import { Appearance } from './Appearance'
import type { OpenSignIn } from './SignIn'

interface Props {
  today: Day
  openHighlights: () => void
  openSignIn: OpenSignIn
}

export function Profile({ today, openHighlights, openSignIn }: Props) {
  const { logs } = useLittle().data
  const [name, setName] = useState(myName)
  const [sharing, setSharing] = useState(false)

  const hasSteps = (month: Day) => Object.entries(logs).some(([d, ids]) => monthStart(d) === month && ids.length > 0)
  // In the first days of a month, the one that just ended is the one to show.
  const now = monthStart(today)
  const ended = addMonths(now, -1)
  const month = (Number(today.slice(8)) <= 3 || !hasSteps(now)) && hasSteps(ended) ? ended : now

  return (
    <>
      <header className="top"><h1>Profile</h1></header>
      <div className="me-row">
        {name.trim() ? <Face name={name.trim()} me /> : <span className="face me" aria-hidden="true"><UserRound /></span>}
        <label>Your name<input dir="auto" autoComplete="given-name" value={name} maxLength={24} placeholder="What should we call you?" onChange={(e) => { setName(e.target.value); rememberMyName(e.target.value.trim()) }} /></label>
      </div>
      <ul className="cards">
        <li>
          <button className="habit" onClick={openHighlights}>
            <span className="tile"><Star aria-hidden="true" /></span>
            <span className="text"><b>Highlights</b><small>Your last 6 months</small></span>
            <Icon name="right" />
          </button>
        </li>
        {hasSteps(month) && (
          <li>
            <button className="habit" onClick={() => setSharing(true)}>
              <span className="tile"><Share aria-hidden="true" /></span>
              <span className="text"><b>Share my month</b><small>A picture of your {format(month, { month: 'long' })}</small></span>
              <Icon name="right" />
            </button>
          </li>
        )}
      </ul>
      {sharing && <ShareSheet month={month} today={today} close={() => setSharing(false)} />}
      <Appearance />
      <Account openSignIn={openSignIn} />
    </>
  )
}
