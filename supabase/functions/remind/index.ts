import { createClient } from '@supabase/supabase-js'
import webpush from 'web-push'
import { addDays } from '../../../src/domain/dates.ts'
import type { AppData, Habit } from '../../../src/domain/types.ts'
import { needsToday } from '../../../src/domain/progress.ts'
import { checkinDue, checkinMessage, type GroupNews } from './checkin.ts'
import { cheerMessage, nudgeMessage, testMessage, type Message } from './messages.ts'
import { localNow, plan, turnOf, type Reminder } from './plan.ts'

const APP_URL = 'https://getlittle.vercel.app/'
const PUSH_HOSTS = ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com', '.notify.windows.com']

const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
const db = createClient(Deno.env.get('SUPABASE_URL')!, key, { auth: { persistSession: false } })

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
}
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })

/** Throws on a database error instead of carrying on with nothing. */
async function rows<T>(query: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data as T
}

async function config(name: string): Promise<string | undefined> {
  const found = await rows(db.from('server_config').select('value').eq('key', name))
  return found[0]?.value
}

/** Push signing keys, made on first use and kept in the server-only table. */
async function vapid(): Promise<{ publicKey: string; privateKey: string }> {
  const saved = await config('vapid')
  if (saved) return JSON.parse(saved)
  const value = JSON.stringify(webpush.generateVAPIDKeys())
  await rows(db.from('server_config').upsert({ key: 'vapid', value }, { onConflict: 'key', ignoreDuplicates: true }).select())
  // Read back, in case another request stored its pair first.
  return JSON.parse((await config('vapid'))!)
}

interface Subscription { endpoint: string; p256dh: string; auth: string }

const allowed = (endpoint: string) => {
  const { protocol, hostname } = new URL(endpoint)
  return protocol === 'https:' && PUSH_HOSTS.some((h) => (h.startsWith('.') ? hostname.endsWith(h) : hostname === h))
}

async function send(subs: Subscription[], message: Message & { badge?: number }, tag: string): Promise<number> {
  const keys = await vapid()
  let sent = 0
  for (const s of subs) {
    if (!allowed(s.endpoint)) continue
    try {
      const { method, headers, body } = webpush.generateRequestDetails(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ ...message, tag }),
        { vapidDetails: { subject: APP_URL, ...keys }, TTL: 3 * 3600, urgency: 'high' },
      )
      const res = await fetch(s.endpoint, { method, headers: headers as Record<string, string>, body })
      if (res.ok) sent++
      // The phone unsubscribed or removed the app.
      else if (res.status === 404 || res.status === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
      else console.error('push refused', res.status, await res.text())
    } catch (e) {
      console.error('push failed', e)
    }
  }
  return sent
}

/** One push a day from each member to another, worded by whether they still have steps left. */
async function nudge(from: string, to: string, groupId: string, cheer: boolean): Promise<'sent' | 'already' | 'off' | null> {
  const members = await rows(db.from('group_members').select('user_id, name').eq('group_id', groupId).in('user_id', [from, to]))
  const sender = members.find((m: { user_id: string }) => m.user_id === from)
  if (from === to || !sender || members.length < 2) return null
  const [{ name }] = await rows(db.from('groups').select('name').eq('id', groupId))
  const subs = await rows(db.from('push_subscriptions').select('*').eq('user_id', to))
  if (!subs.length) return 'off'
  const day = new Date().toISOString().slice(0, 10)
  const claimed = await rows(db.from('sent_reminders').upsert({ user_id: to, day, kind: `from:${from}` }, { ignoreDuplicates: true }).select())
  if (!claimed.length) return 'already'
  const message = cheer ? cheerMessage(sender.name, name) : nudgeMessage(sender.name, name, Number(day.slice(8)))
  return (await send(subs, message, `from:${from}`)) ? 'sent' : 'off'
}

/** Today's steps by the others in one of this person's groups. Counts only what the group can already see. */
async function groupNews(userId: string, today: string, turn: number): Promise<GroupNews | undefined> {
  const mine = await rows(db.from('group_members').select('group_id').eq('user_id', userId).order('group_id'))
  if (!mine.length) return
  // Half the turns are about groups, so halve it to visit every group.
  const id = mine[Math.floor(turn / 2) % mine.length].group_id
  const [groups, members, shared] = await Promise.all([
    rows(db.from('groups').select('name').eq('id', id)),
    rows(db.from('group_members').select('user_id').eq('group_id', id).neq('user_id', userId)),
    rows(db.from('shared_habits').select('id').eq('group_id', id)),
  ])
  if (!groups.length || !members.length || !shared.length) return
  const people = members.map((m: { user_id: string }) => m.user_id)
  const [links, logs] = await Promise.all([
    rows(db.from('shared_links').select('user_id, habit_id').in('shared_id', shared.map((s: { id: string }) => s.id)).in('user_id', people)),
    rows(db.from('logs').select('user_id, ids').eq('day', today).in('user_id', people)),
  ])
  const done = new Map(logs.map((l: { user_id: string; ids: string[] }) => [l.user_id, l.ids]))
  return { name: groups[0].name, steps: links.filter((l: { user_id: string; habit_id: string }) => done.get(l.user_id)?.includes(l.habit_id)).length }
}

async function remindUser(userId: string, subs: Subscription[], now: Date) {
  const settings = (await rows(db.from('reminders').select('*').eq('user_id', userId)))[0]
  if (!settings) return
  const { today, time } = localNow(now, settings.timezone)
  const [habitRows, logRows] = await Promise.all([
    rows(db.from('habits').select('data').eq('user_id', userId).eq('deleted', false).order('position')),
    // Enough to cover the current month and week.
    rows(db.from('logs').select('day, ids').eq('user_id', userId).gte('day', addDays(today, -40))),
  ])
  const habits = habitRows.map((r: { data: Habit }) => r.data)
  const logs: AppData['logs'] = Object.fromEntries(logRows.map((r: { day: string; ids: string[] }) => [r.day, r.ids]))
  const due: Reminder[] = plan({ habits, logs }, settings, today, time)
  if (checkinDue({ habits, logs }, settings, userId, today, time)) {
    const turn = turnOf(today)
    // The message works without news too.
    const news = await groupNews(userId, today, turn).catch((e) => void console.error('no group news', e))
    due.push({ kind: 'checkin', badge: needsToday(habits, logs, today).length, ...checkinMessage(turn, news || undefined) })
  }
  for (const { kind, ...message } of due) {
    // Claiming first means overlapping runs can't send it twice.
    const claim = { user_id: userId, day: today, kind }
    const claimed = await rows(db.from('sent_reminders').upsert(claim, { ignoreDuplicates: true }).select())
    if (claimed.length) await send(subs, message, kind)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { action, to, group, cheer } = await req.json()

    if (action === 'cron') {
      const secret = await config('cron_secret')
      if (!secret || req.headers.get('x-cron-secret') !== secret) return reply({ error: 'Not allowed' }, 401)
      const subs = await rows(db.from('push_subscriptions').select('*'))
      const byUser = Map.groupBy(subs as (Subscription & { user_id: string })[], (s) => s.user_id)
      const now = new Date()
      for (const [userId, list] of byUser) {
        // One person's bad data must not stop everyone else's reminders.
        await remindUser(userId, list, now).catch((e) => console.error('user skipped', e))
      }
      return reply({ users: byUser.size })
    }

    const { data } = await db.auth.getUser(req.headers.get('authorization')?.replace('Bearer ', '') ?? '')
    if (!data.user) return reply({ error: 'Sign in first' }, 401)
    if (action === 'key') return reply({ publicKey: (await vapid()).publicKey })
    if (action === 'test') {
      const subs = await rows(db.from('push_subscriptions').select('*').eq('user_id', data.user.id))
      const settings = (await rows(db.from('reminders').select('*').eq('user_id', data.user.id)))[0]
      return reply({ sent: await send(subs, testMessage(settings?.voice ?? 'f'), 'test') })
    }
    if (action === 'nudge') {
      const result = await nudge(data.user.id, String(to), String(group), !!cheer)
      return result ? reply({ result }) : reply({ error: 'Not in this group' }, 403)
    }
    return reply({ error: 'Unknown action' }, 400)
  } catch (e) {
    console.error(e)
    return reply({ error: 'Something went wrong' }, 500)
  }
})
