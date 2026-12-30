import { toDay } from '../domain/dates.ts'
import { habitIdeas } from '../domain/habits.ts'
import type { AppData } from '../domain/types.ts'
import { createStore } from './createStore.ts'
import { demoData } from './demo.ts'
import type { Pending } from './merge.ts'

/** ?demo shows sample data, and never saves or sends anything. */
export const isDemo = new URLSearchParams(location.search).has('demo')

interface State {
  data: AppData
  pending: Pending
  /** Account this device's data belongs to, once it has synced. */
  owner: string | null
  user: { id: string; email: string } | null
  status: 'idle' | 'syncing' | 'offline'
}

const DATA = 'little:data'
const META = 'little:sync'

const read = <T>(key: string): T | null => JSON.parse(localStorage.getItem(key) ?? 'null')

/** Data saved before habits had drawn icons kept an emoji instead. */
function withIcons(data: AppData): AppData {
  const known = new Map(habitIdeas('2026-01-01').map((h) => [h.id, h.icon]))
  return { ...data, habits: data.habits.map((h) => (h.icon ? h : { ...h, icon: known.get(h.id) ?? 'sprout' })) }
}

/** A device nobody has used yet. */
export const fresh = (): Pick<State, 'data' | 'pending' | 'owner'> => ({
  data: { version: 1, habits: [], logs: {} },
  pending: { habits: {}, days: {} },
  owner: null,
})

function initial(): State {
  if (isDemo) return { ...fresh(), data: demoData(toDay(new Date())), user: { id: 'me', email: '' }, status: 'idle' }
  const saved = read<AppData>(DATA)
  return { ...fresh(), ...(saved && { data: withIcons(saved) }), ...read<Pick<State, 'pending' | 'owner'>>(META), user: null, status: 'idle' }
}

const store = createStore(initial())
export const getState = store.get
export const subscribe = store.subscribe
export const useLittle = store.use

/** Changes the state, and keeps a copy on the device. */
export function setState(next: Partial<State>) {
  const state = { ...store.get(), ...next }
  // Saved before anyone is told, so a full or blocked storage fails loudly instead of losing steps.
  if (!isDemo && ('data' in next || 'pending' in next || 'owner' in next)) {
    localStorage.setItem(DATA, JSON.stringify(state.data))
    localStorage.setItem(META, JSON.stringify({ pending: state.pending, owner: state.owner }))
  }
  store.set(state)
}
