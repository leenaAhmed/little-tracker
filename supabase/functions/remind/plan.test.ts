import { describe, expect, it } from 'vitest'
import { CATEGORIES, inCategory } from '../../../src/domain/categories'
import { starterHabits } from '../../../src/domain/habits'
import { addDays } from '../../../src/domain/dates'
import { habitMessage, label } from './messages'
import { localNow, plan } from './plan'

const today = '2026-12-30' // Wednesday; the week ends Friday
const habits = starterHabits('2026-11-01')
const DAILY = ['quran-read', 'quran-memorize', 'spanish', 'skin']
const settings = { nudge_at: '18:00', night_at: '21:00' }
const weekly = { '2026-12-27': ['english', 'career', 'gym', 'hair', 'outing', 'mama'], '2026-12-28': ['english', 'career', 'gym', 'hair', 'mama'], '2026-12-29': ['english', 'career', 'gym'] }

describe('plan', () => {
  it('sends the night reminder only in its window', () => {
    const kinds = (t: string) => plan({ habits, logs: {} }, settings, today, t).map((r) => r.kind)
    expect(kinds('20:59')).toEqual([])
    expect(kinds('21:00')).toEqual(['night'])
    expect(kinds('21:29')).toEqual(['night'])
    expect(kinds('21:30')).toEqual([])
    expect(kinds('18:05')).toEqual(['nudge'])
  })
  it('stays quiet when nothing is left', () => {
    const logs = { ...weekly, [today]: DAILY }
    expect(plan({ habits, logs }, settings, today, '21:00')).toEqual([])
    expect(plan({ habits, logs }, settings, today, '18:00')).toEqual([])
  })
  it('names what is left', () => {
    const [r] = plan({ habits, logs: { ...weekly, [today]: ['quran-read', 'skin'] } }, settings, today, '21:00')
    expect(r.title).toContain('خطوتين')
    expect(r.body).toContain('حفظ القرآن، الأسباني')
  })
  it('includes a weekly habit once it cannot skip today', () => {
    const only = habits.filter((h) => h.id === 'gym')
    expect(plan({ habits: only, logs: {} }, settings, '2026-12-29', '21:00')).toEqual([]) // 4 days left for 3
    expect(plan({ habits: only, logs: {} }, settings, today, '21:00')).toHaveLength(1) // 3 left for 3
  })
  it('uses a habit’s own time, until it is done or its goal is met', () => {
    const own = habits.map((h) => (h.id === 'gym' ? { ...h, remindAt: '17:00' } : h))
    expect(plan({ habits: own, logs: {} }, settings, today, '17:00').map((r) => r.kind)).toEqual(['habit:gym'])
    expect(plan({ habits: own, logs: weekly }, settings, today, '17:00')).toEqual([])
  })
  it('can be switched off', () => {
    expect(plan({ habits, logs: {} }, { nudge_at: null, night_at: null }, today, '21:00')).toEqual([])
  })
  it('changes the message from one day to the next', () => {
    const titles = Array.from({ length: 4 }, (_, i) => plan({ habits, logs: {} }, settings, addDays(today, i), '21:00')[0].title)
    expect(new Set(titles).size).toBe(4)
  })
})

it('keeps the name of a renamed habit', () => {
  expect(label({ ...habits[0], name: 'Surah Al-Kahf' })).toBe('Surah Al-Kahf')
  for (const h of habits) for (let i = 0; i < 5; i++) expect(JSON.stringify(habitMessage(h, 15, i))).not.toContain('undefined')
})

it('knows the local day', () => {
  expect(localNow(new Date('2026-12-30T22:30:00Z'), 'Africa/Cairo')).toEqual({ today: '2026-12-31', time: '00:30' })
  expect(localNow(new Date('2026-07-01T18:00:00Z'), 'Africa/Cairo').time).toBe('21:00')
})

it('has a message for every category, and mentions the mushaf only for Quran', () => {
  const custom = { ...habits[0], id: 'x', name: 'الصلاة' }
  for (const { id } of CATEGORIES) {
    for (let turn = 0; turn < 6; turn++) {
      const { title, body } = habitMessage({ ...custom, ...inCategory(id) }, 10, turn)
      expect(title && body).toBeTruthy()
      expect(body).not.toContain('المصحف')
    }
  }
  expect([0, 1, 2].some((t) => habitMessage(habits[0], 10, t).body.includes('المصحف'))).toBe(true)
})
