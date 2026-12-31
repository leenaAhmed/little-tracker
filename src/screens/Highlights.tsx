import { useState } from 'react'
import { BackHeader } from '../components/BackHeader'
import { HabitIcon } from '../components/HabitIcon'
import { percent, times } from '../components/format'
import { useLittle } from '../data/store'
import { categoryOf } from '../domain/categories'
import { format } from '../domain/dates'
import { highlights, type HabitTotal } from '../domain/highlights'
import type { Day } from '../domain/types'

const monthName = (d: Day) => format(d, { month: 'long' })

export function Highlights({ today, back }: { today: Day; back: () => void }) {
  const { data } = useLittle()
  const h = highlights(data, today)
  const [picked, setPicked] = useState(h.months.length - 1)
  const hours = h.minutes / 60
  const ranked = h.totals.filter((t) => t.times).sort((a, b) => b.times - a.times)

  return (
    <>
      <BackHeader title="Highlights" back={back} />
      <section className="hero">
        <p>{format(h.months[0].month, { month: 'long', year: 'numeric' })} to {format(today, { month: 'long', year: 'numeric' })}</p>
        <strong>{h.times.toLocaleString('en')}</strong>
        <p>{h.times === 1 ? 'small step' : 'small steps'} on {h.activeDays} {h.activeDays === 1 ? 'day' : 'days'}</p>
        {h.minutes > 0 && <p>{hours < 1 ? `${h.minutes} minutes` : `${Math.round(hours)} ${Math.round(hours) === 1 ? 'hour' : 'hours'}`} on habits with a set time</p>}
      </section>

      {h.times === 0 && <p className="empty">Check off your first habit and your story starts here.</p>}

      <section className="panel">
        <h2>Goals met each month</h2>
        <p className="readout" aria-live="polite">
          <b>{percent(h.months[picked].ratio)}</b> {h.months[picked].ratio === null ? `no score in ${monthName(h.months[picked].month)}` : `in ${monthName(h.months[picked].month)}`}
        </p>
        <div className="chart">
          {h.months.map((m, i) => (
            <button
              key={m.month}
              aria-pressed={i === picked}
              aria-label={`${monthName(m.month)}: ${m.ratio === null ? 'no score' : percent(m.ratio)}`}
              onClick={() => setPicked(i)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(i)}
            >
              <span className="col"><i style={{ height: `${(m.ratio ?? 0) * 100}%` }} /></span>
              <span>{format(m.month, { month: 'short' })}</span>
            </button>
          ))}
        </div>
      </section>

      {(h.best || h.steadiest || h.improved) && (
        <section className="facts">
          {h.steadiest && <Fact title="Most consistent" item={h.steadiest} note={`${percent(h.steadiest.average)} of its goal on average`} />}
          {h.improved && <Fact title="Most improved" item={h.improved} note={`Up ${Math.round(h.improved.change! * 100)} points`} />}
          {h.best && (
            <div className="fact">
              <h2>Best month</h2>
              <b>{monthName(h.best.month)}</b>
              <small>{percent(h.best.ratio)} of your goals met</small>
            </div>
          )}
        </section>
      )}

      {ranked.length > 0 && (
        <section className="panel">
          <h2>What you did</h2>
          <ul className="totals">
            {ranked.map((t) => (
              <li key={t.habit.id} className={`g-${categoryOf(t.habit)}`}>
                <HabitIcon habit={t.habit} />
                <span dir="auto">{t.habit.name}</span>
                <b>{times(t.times)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

const Fact = ({ title, item, note }: { title: string; item: HabitTotal; note: string }) => (
  <div className={`fact g-${categoryOf(item.habit)}`}>
    <h2>{title}</h2>
    <b dir="auto">{item.habit.name}</b>
    <small>{note}</small>
  </div>
)
