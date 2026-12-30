import { cloud, pull, push } from './cloud.ts'
import { merge } from './merge.ts'
import { fresh, getState, isDemo, setState } from './store.ts'

const SAVE_DELAY = 800

let timer: ReturnType<typeof setTimeout> | undefined
/** Syncs shortly, so a run of quick taps goes up together. */
export function scheduleSync() {
  clearTimeout(timer)
  timer = setTimeout(sync, SAVE_DELAY)
}

let running: Promise<boolean> | null = null
/** Resolves to true once everything on this device is in the cloud. */
export function sync(): Promise<boolean> {
  const { user } = getState()
  if (isDemo || !user) return Promise.resolve(false)
  running ??= run(user.id).finally(() => (running = null))
  return running
}

/** Edits made after `sent` was uploaded. */
const unsent = (now: Record<string, number>, sent: Record<string, number>) =>
  Object.fromEntries(Object.entries(now).filter(([key, n]) => sent[key] !== n))

async function run(userId: string): Promise<boolean> {
  setState({ status: 'syncing' })
  try {
    // Another person's data was left here: their account has it, this one must not get it.
    const { owner } = getState()
    if (owner && owner !== userId) setState(fresh())

    const remote = await pull()
    // Signed out, or switched account, while waiting.
    if (getState().user?.id !== userId) return false
    const local = getState()
    setState({ ...merge(local.data, local.pending, remote, !local.owner), owner: userId })

    const { data, pending: sent } = getState()
    await push(userId, data, sent)
    const { pending } = getState()
    const left = { habits: unsent(pending.habits, sent.habits), days: unsent(pending.days, sent.days) }
    setState({ pending: left, status: 'idle' })

    const clean = !Object.keys(left.habits).length && !Object.keys(left.days).length
    if (!clean) scheduleSync()
    return clean
  } catch (e) {
    console.warn('Sync failed, will retry', e)
    setState({ status: 'offline' })
    return false
  }
}

/** Signs out and clears this device. Refuses while something isn't saved to the account yet. */
export async function signOut(): Promise<boolean> {
  if (running && !(await running)) return false
  if (!(await sync())) return false
  await cloud.auth.signOut({ scope: 'local' })
  setState({ ...fresh(), user: null, status: 'idle' })
  return true
}

/** Follows sign-in and sign-out, and catches up whenever the app is back in view or online. */
export function startSync() {
  if (isDemo) return
  cloud.auth.onAuthStateChange((_event, session) => {
    const user = session ? { id: session.user.id, email: session.user.email ?? '' } : null
    if (user?.id === getState().user?.id) return
    setState({ user })
    // Outside this callback, as the auth client is locked while it runs.
    if (user) setTimeout(sync)
  })
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sync())
  window.addEventListener('online', () => sync())
}
