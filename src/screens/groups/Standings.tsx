import type { ReactNode } from 'react'
import { percent } from '../../components/format'
import type { Standing } from '../../domain/groups'
import { Face } from '../../components/Face'

/** Everyone's week in order, each with one button of the page's choosing. */
export function Standings({ board, me, total, action }: { board: Standing[]; me: string; total: number; action: (s: Standing) => ReactNode }) {
  return (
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
          {s.id !== me && action(s)}
        </li>
      ))}
    </ol>
  )
}
