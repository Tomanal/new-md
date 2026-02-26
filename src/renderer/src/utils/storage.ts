export const STORAGE_KEYS = {
  enabledWidgets: 'newmd.enabledWidgets.v2',
  tasks: 'newmd.tasks.v2',
  events: 'newmd.events.v2',
  reminders: 'newmd.reminders.v2',
  memo: 'newmd.memo.v2',
  agentSync: 'newmd.agentSync.v2',
  sidebarOpen: 'newmd.sidebarOpen',
} as const

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      return fallback
    }
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}
