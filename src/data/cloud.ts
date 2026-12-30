import { createClient } from '@supabase/supabase-js'
import type { AppData, Habit } from '../domain/types.ts'
import type { Pending, Remote } from './merge.ts'

// Both values are public by design. The database rules keep each person's rows private.
export const cloud = createClient('https://dfxjgjebbzjjsilhkxgy.supabase.co', 'sb_publishable_HdXPfErZqeXgo2dtRq6Lug_UZXMiOrJ', {
  auth: { storageKey: 'little:session' },
})

const PAGE = 1000

export async function pull(): Promise<Remote> {
  const { data: habits } = await cloud.from('habits').select('data, deleted').order('position').throwOnError()
  const logs: AppData['logs'] = {}
  const notes: Remote['notes'] = {}
  for (let from = 0; ; from += PAGE) {
    const { data } = await cloud.from('logs').select('day, ids, notes').order('day').range(from, from + PAGE - 1).throwOnError()
    for (const row of data) {
      logs[row.day] = row.ids
      if (row.notes && Object.keys(row.notes).length) notes[row.day] = row.notes
    }
    if (data.length < PAGE) break
  }
  return { habits: habits.map((r) => ({ habit: r.data as Habit, deleted: r.deleted })), logs, notes }
}

export async function push(user_id: string, data: AppData, pending: Pending) {
  const habitIds = Object.keys(pending.habits)
  const days = Object.keys(pending.days)
  if (habitIds.length) {
    const rows = habitIds.map((id) => {
      const position = data.habits.findIndex((h) => h.id === id)
      return { user_id, id, position: Math.max(0, position), data: data.habits[position] ?? { id }, deleted: position < 0 }
    })
    await cloud.from('habits').upsert(rows).throwOnError()
  }
  if (days.length) {
    await cloud.from('logs').upsert(days.map((day) => ({ user_id, day, ids: data.logs[day] ?? [], notes: data.notes?.[day] ?? {} }))).throwOnError()
  }
}
