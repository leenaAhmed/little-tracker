import type { AppData } from '../domain/types'

/** Where the data lives. Screens never touch it, so moving to a cloud store only means a new Store. */
export interface Store {
  load(): AppData | null
  save(data: AppData): void
}

const KEY = 'little:data'

export const deviceStore: Store = {
  load() {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as AppData) : null
  },
  save(data) {
    localStorage.setItem(KEY, JSON.stringify(data))
  },
}
