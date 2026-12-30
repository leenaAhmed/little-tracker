import { daysBetween, format, weekStart } from '../../domain/dates'
import type { MonthSummary } from '../../domain/summary'
import { percent, times } from '../../components/format'

/** The size of an Instagram story. */
export const WIDTH = 1080
export const HEIGHT = 1920
/** As many habits as fit. */
export const MAX_HABITS = 3

export interface CardOptions {
  name: string
  score: boolean
  /** Ids of the habits to name. */
  habits: string[]
}

const EDGE = 110
const INK = '#26332f'
const SOFT = '#66716c'
const GREEN = '#2b6b5c'
/** Days from nothing to everything: a dot that grows and deepens. */
const DOTS = [
  { size: 9, color: '#d5d0c4' },
  { size: 18, color: '#a9cdc2' },
  { size: 25, color: '#7fb3a4' },
  { size: 32, color: '#4f9482' },
  { size: 39, color: GREEN },
]
const font = (weight: number, size: number) => `${weight} ${size}px 'Nunito Variable', 'Baloo Bhaijaan 2 Variable', system-ui, sans-serif`

/** Canvas doesn't wait for fonts. */
export const loadFonts = (text: string) => Promise.all([700, 800].map((w) => document.fonts.load(font(w, 48), `${text} Aأ`)))

export function drawCard(ctx: CanvasRenderingContext2D, m: MonthSummary, { name, score, habits }: CardOptions) {
  const text = (value: string, x: number, y: number, weight: number, size: number, color: string, room = WIDTH - EDGE - x) => {
    ctx.font = font(weight, size)
    ctx.fillStyle = color
    // Word order follows the first letter, as dir="auto" does on the screens.
    ctx.direction = /^[^A-Za-z]*[\u0600-\u06ff]/.test(value) ? 'rtl' : 'ltr'
    let shown = value
    while (ctx.measureText(shown).width > room) shown = `${shown.replace(/…$/, '').slice(0, -1).trimEnd()}…`
    ctx.fillText(shown, x, y)
  }
  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = '#f8f6f1'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  // Stories cover the top and bottom with their own buttons, so both stay clear.
  if (name) text(name, EDGE, 285, 700, 48, SOFT)
  text(format(m.month, { month: 'long' }), EDGE, 375, 800, 92, INK)

  const withScore = score && m.ratio !== null
  text(withScore ? percent(m.ratio) : String(m.steps), EDGE - 8, 610, 800, 250, GREEN)
  text(withScore ? 'of my goals met' : m.steps === 1 ? 'small step' : 'small steps', EDGE, 690, 700, 50, SOFT)

  const picked = m.habits.filter((h) => habits.includes(h.habit.id)).slice(0, MAX_HABITS)
  const blanks = daysBetween(weekStart(m.month), m.month)
  const rows = Math.ceil((blanks + m.days.length) / 7)
  const column = (WIDTH - 2 * EDGE - 78) / 6
  const top = 800
  const row = Math.min(112, (picked.length ? 500 : 640) / rows)
  m.days.forEach((level, i) => {
    const at = blanks + i
    const { size, color } = DOTS[level ?? 0]
    dot(EDGE + 39 + (at % 7) * column, top + Math.floor(at / 7) * row, level === null ? 5 : size, color)
  })

  let y = top + (rows - 1) * row + 165
  const stats: [number, string][] = [[m.activeDays, m.activeDays === 1 ? 'active day' : 'active days']]
  if (m.streak > 1) stats.push([m.streak, 'days in a row'])
  if (withScore) stats.unshift([m.steps, m.steps === 1 ? 'small step' : 'small steps'])
  stats.forEach(([n, label], i) => {
    const x = EDGE + i * 295
    text(String(n), x, y, 800, 84, INK, 270)
    text(label, x, y + 50, 700, 36, SOFT, 280)
  })

  y += 135
  for (const { habit, times: n } of picked) {
    dot(EDGE + 14, y - 14, 14, DOTS[3].color)
    ctx.font = font(700, 42)
    ctx.direction = 'ltr'
    const count = times(n)
    const width = ctx.measureText(count).width
    text(habit.name, EDGE + 52, y, 700, 42, INK, WIDTH - 2 * EDGE - 52 - width - 40)
    text(count, WIDTH - EDGE - width, y, 700, 42, SOFT, width + 1)
    y += 74
  }

  // The logo, and where to find it.
  dot(EDGE + 9, 1748, 9, '#a9cdc2')
  dot(EDGE + 37, 1741, 15, '#4f9482')
  dot(EDGE + 79, 1731, 24, GREEN)
  text('Little', EDGE + 122, 1755, 800, 50, INK)
  ctx.font = font(700, 36)
  text(location.host, WIDTH - EDGE - ctx.measureText(location.host).width, 1755, 700, 36, SOFT)
}
