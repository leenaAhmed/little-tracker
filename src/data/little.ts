import { toDay } from '../domain/dates.ts'
import { starterHabits } from '../domain/habits.ts'
import type { AppData, Day, Habit } from '../domain/types.ts'
import { cloud, pull, push } from './cloud.ts'
import { demoData } from './demo.ts'
import { merge, type Pending } from './merge.ts'

export const isDemo = new URLSearchParams(location.search).has('demo')

export type SyncStatus = 'idle' | 'syncing' | 'offline'

interface State {
  data: AppData
  pending: Pending
  /** Account this device's data belongs to, once it has synced. */
  owner: string | null
  user: { id: string; email: string } | null
  status: SyncStatus
}

const DATA = 'little:data'
const META = 'little:sync'
const read = <T>(key: string): T | null => JSON.parse(localStorage.getItem(key) ?? 'null')
/** Data saved before habits had drawn icons kept an emoji instead. */
const withIcons = (data: AppData | null) => {
  const starters = new Map(starterHabits('2026-01-01').map((h) => [h.id, h.icon]))
  return data && { ...data, habits: data.habits.map((h) => (h.icon ? h : { ...h, icon: starters.get(h.id) ?? 'sprout' })) }
}
const fresh = () => ({
  data: { version: 1, habits: [], logs: {} } as AppData,
  pending: { habits: {}, days: {} } as Pending,
  owner: null,
})

let state: State = {
  ...fresh(),
  ...(isDemo ? { data: demoData(toDay(new Date())) } : { data: withIcons(read<AppData>(DATA)) ?? fresh().data, ...(read<Pick<State, 'pending' | 'owner'>>(META) ?? {}) }),
  user: isDemo ? { id: 'me', email: '' } : null,
  status: 'idle',
}
const listeners = new Set<() => void>()

export const getState = () => state
export const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function set(next: Partial<State>) {
  state = { ...state, ...next }
  if (!isDemo && ('data' in next || 'pending' in next || 'owner' in next)) {
    localStorage.setItem(DATA, JSON.stringify(state.data))
    localStorage.setItem(META, JSON.stringify({ pending: state.pending, owner: state.owner }))
  }
  listeners.forEach((fn) => fn())
}

const bump = (map: Record<string, number>, keys: string[]) => ({ ...map, ...Object.fromEntries(keys.map((k) => [k, (map[k] ?? 0) + 1])) })

function edit(data: AppData, changed: { habits?: string[]; days?: Day[] }) {
  const { pending } = state
  set({ data, pending: { habits: bump(pending.habits, changed.habits ?? []), days: bump(pending.days, changed.days ?? []) } })
  scheduleSync()
}

export function toggle(id: string, day: Day) {
  const ids = state.data.logs[day] ?? []
  const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
  edit({ ...state.data, logs: { ...state.data.logs, [day]: next } }, { days: [day] })
}

export function setNote(id: string, day: Day, text: string) {
  const { [id]: _, ...others } = state.data.notes?.[day] ?? {}
  edit({ ...state.data, notes: { ...state.data.notes, [day]: text ? { ...others, [id]: text } : others } }, { days: [day] })
}

export function saveHabit(habit: Habit) {
  const { habits } = state.data
  const exists = habits.some((h) => h.id === habit.id)
  edit({ ...state.data, habits: exists ? habits.map((h) => (h.id === habit.id ? habit : h)) : [...habits, habit] }, { habits: [habit.id] })
}

export function addHabits(list: Habit[]) {
  edit({ ...state.data, habits: [...state.data.habits, ...list] }, { habits: list.map((h) => h.id) })
}

export function deleteHabit(id: string) {
  const logs = { ...state.data.logs }
  const notes = { ...state.data.notes }
  const days = [...new Set([...Object.keys(logs), ...Object.keys(notes)])].filter((d) => logs[d]?.includes(id) || notes[d]?.[id])
  for (const d of days) {
    logs[d] = (logs[d] ?? []).filter((x) => x !== id)
    const { [id]: _, ...others } = notes[d] ?? {}
    notes[d] = others
  }
  edit({ ...state.data, habits: state.data.habits.filter((h) => h.id !== id), logs, notes }, { habits: [id], days })
}

let timer: ReturnType<typeof setTimeout> | undefined
function scheduleSync() {
  clearTimeout(timer)
  timer = setTimeout(sync, 800)
}

let running: Promise<boolean> | null = null
/** Resolves to true once everything on this device is in the cloud. */
export function sync(): Promise<boolean> {
  if (isDemo || !state.user) return Promise.resolve(false)
  running ??= runSync(state.user.id).finally(() => (running = null))
  return running
}

async function runSync(userId: string): Promise<boolean> {
  set({ status: 'syncing' })
  try {
    // Another person's data was left here: their account has it, this one must not get it.
    if (state.owner && state.owner !== userId) set(fresh())
    const remote = await pull()
    if (state.user?.id !== userId) return false
    set({ ...merge(state.data, state.pending, remote, !state.owner), owner: userId })
    const sent = state.pending
    await push(userId, state.data, sent)
    const left = (now: Record<string, number>, was: Record<string, number>) => Object.fromEntries(Object.entries(now).filter(([k, n]) => was[k] !== n))
    set({ pending: { habits: left(state.pending.habits, sent.habits), days: left(state.pending.days, sent.days) }, status: 'idle' })
    const clean = !Object.keys(state.pending.habits).length && !Object.keys(state.pending.days).length
    if (!clean) scheduleSync()
    return clean
  } catch (e) {
    console.warn('Sync failed, will retry', e)
    set({ status: 'offline' })
    return false
  }
}

/** Signs out and clears this device. Refuses while something isn't saved to the account yet. */
export async function signOut(): Promise<boolean> {
  if (running && !(await running)) return false
  if (!(await sync())) return false
  await cloud.auth.signOut({ scope: 'local' })
  set({ ...fresh(), user: null, status: 'idle' })
  return true
}

if (!isDemo) {
  cloud.auth.onAuthStateChange((_event, session) => {
    const user = session ? { id: session.user.id, email: session.user.email ?? '' } : null
    if (user?.id === state.user?.id) return
    set({ user })
    // Outside this callback, as the auth client is locked while it runs.
    if (user) setTimeout(sync)
  })
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sync())
  window.addEventListener('online', () => sync())
}
