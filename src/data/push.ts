import { cloud } from './cloud.ts'

export interface Reminders {
  nudge_at: string | null
  night_at: string | null
  /** One message a day, at a changing time, when there are no steps yet. */
  checkin: boolean
  /** Who the messages talk to, as Egyptian Arabic differs for a woman (f) and a man (m). Null until chosen. */
  voice: 'f' | 'm' | null
}
export const DEFAULTS: Reminders = { nudge_at: '18:00', night_at: '21:00', checkin: true, voice: null }

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const bytes = (base64: string) => Uint8Array.from(atob(base64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

const subscription = async () => (pushSupported() ? ((await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null) : null)

export const isPushOn = async () => pushSupported() && Notification.permission === 'granted' && !!(await subscription())

async function call<T>(action: 'key' | 'test' | 'nudge', details?: object): Promise<T> {
  const { data, error } = await cloud.functions.invoke('remind', { body: { action, ...details } })
  if (error) throw error
  return data
}

export async function loadReminders(): Promise<Reminders> {
  const { data } = await cloud.from('reminders').select('nudge_at, night_at, checkin, voice').maybeSingle().throwOnError()
  return data ?? DEFAULTS
}

export async function saveReminders(user_id: string, r: Reminders) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  await cloud.from('reminders').upsert({ user_id, timezone, ...r }).throwOnError()
}

/** Call straight from a tap: phones only ask for permission then. */
export async function turnOnPush(user_id: string, r: Reminders): Promise<'on' | 'denied'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  const { publicKey } = await call<{ publicKey: string }>('key')
  const registration = await navigator.serviceWorker.ready
  const sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) })
  const { endpoint, keys } = sub.toJSON()
  await cloud.from('push_subscriptions').upsert({ endpoint, user_id, p256dh: keys!.p256dh, auth: keys!.auth }).throwOnError()
  await saveReminders(user_id, r)
  return 'on'
}

export async function turnOffPush() {
  const sub = await subscription()
  if (!sub) return
  await cloud.from('push_subscriptions').delete().eq('endpoint', sub.endpoint).throwOnError()
  await sub.unsubscribe()
}

export const sendTest = async () => (await call<{ sent: number }>('test')).sent > 0

export const nudge = async (to: string, group: string, cheer: boolean) =>
  (await call<{ result: 'sent' | 'already' | 'off' }>('nudge', { to, group, cheer })).result
