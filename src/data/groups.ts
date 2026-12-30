import { addDays, toDay, weekStart } from '../domain/dates.ts'
import { findMatch, sharedGoal, type Group } from '../domain/groups.ts'
import { currentGoal } from '../domain/habits.ts'
import type { Habit } from '../domain/types.ts'
import { cloud } from './cloud.ts'
import { demoGroups } from './demo.ts'
import { createStore } from './createStore.ts'
import { saveHabit } from './actions.ts'
import { getState, isDemo, subscribe } from './store.ts'
import { sync } from './sync.ts'

interface State {
  /** null until loaded. */
  groups: Group[] | null
  failed: boolean
}

const now = () => toDay(new Date())
const store = createStore<State>({ groups: isDemo ? demoGroups(now()) : null, failed: false })
export const useGroups = store.use

/** My habits that count for a group. */
export const useSharedIds = () => new Set(store.use().groups?.flatMap((g) => g.habits.map((h) => h.mine ?? '')))

async function rpc<T>(name: string, args: object): Promise<T> {
  const { data, error } = await cloud.rpc(name, args)
  if (error) throw error
  return data as T
}

/** Gives every shared habit a habit of mine: one I have already, or a new one. */
async function linkMine(groups: Group[]) {
  for (const g of groups) {
    for (const shared of g.habits) {
      if (shared.mine) continue
      const id = `shared-${shared.id}`
      const { habits } = getState().data
      const match = habits.find((h) => h.id === id) ?? findMatch(habits, shared)
      if (!match) saveHabit({ id, name: shared.name, icon: shared.icon, group: shared.category, spans: [{ ...sharedGoal(shared), from: now() }] })
      shared.mine = match?.id ?? id
      await rpc('link_habit', { p_shared: shared.id, p_habit: shared.mine })
    }
  }
}

export async function loadGroups() {
  const user = getState().user
  if (isDemo || !user) return
  try {
    // My own latest steps first, so the group sees them. Also makes sure my habits have arrived before linking.
    await sync()
    if (!getState().owner) throw new Error('Not synced yet')
    const from = addDays(weekStart(now()), -7)
    let groups = await rpc<Group[]>('my_groups', { p_from: from })
    if (groups.some((g) => g.habits.some((h) => !h.mine))) {
      await linkMine(groups)
      await sync()
      groups = await rpc<Group[]>('my_groups', { p_from: from })
    }
    if (getState().user?.id === user.id) store.set({ groups, failed: false })
  } catch (e) {
    console.warn('Groups did not load', e)
    store.set({ ...store.get(), failed: true })
  }
}

/** Monthly habits don't fit a weekly challenge. */
export const canShare = (h: Habit) => currentGoal(h).period !== 'month'

/** The server keeps shared names to 40 characters. */
const shortName = (name: string) => (name.length > 40 ? `${name.slice(0, 39).trimEnd()}…` : name)

const toShared = (h: Habit) => {
  const { period, target, minutes } = currentGoal(h)
  return { key: h.id, name: shortName(h.name), icon: h.icon, category: h.group, period, target, minutes: minutes ?? null }
}

export async function createGroup(name: string, myName: string, habits: Habit[]): Promise<string> {
  const id = await rpc<string>('create_group', { p_name: name, p_my_name: myName, p_habits: habits.map(toShared), p_today: now() })
  await loadGroups()
  return id
}

export const previewGroup = (code: string) => rpc<{ id: string; name: string; members: string[]; habits: string[] } | null>('preview_group', { p_code: code })

export async function joinGroup(code: string, myName: string): Promise<string> {
  const id = await rpc<string>('join_group', { p_code: code, p_my_name: myName, p_today: now() })
  await loadGroups()
  return id
}

export async function shareHabits(group: string, habits: Habit[]) {
  await rpc('add_shared_habits', { p_group: group, p_habits: habits.map(toShared) })
  await loadGroups()
}

export async function unshareHabit(shared: string) {
  await rpc('remove_shared_habit', { p_shared: shared })
  await loadGroups()
}

export async function leaveGroup(group: string, user?: string) {
  await rpc('leave_group', { p_group: group, ...(user && { p_user: user }) })
  await loadGroups()
}

/** Loads groups at sign-in, so habits shared since last time appear in Today. */
export function startGroups() {
  if (isDemo) return
  let current: string | null = null
  subscribe(() => {
    const id = getState().user?.id ?? null
    if (id === current) return
    current = id
    store.set({ groups: null, failed: false })
    if (id) setTimeout(loadGroups)
  })
}
