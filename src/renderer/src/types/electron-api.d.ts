export interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date | string
  size: number
}

export type WidgetType = 'tasks' | 'calendar' | 'reminders' | 'memo' | 'recent-files' | 'todos' | 'weather' | 'custom-view' | 'rss-feed' | 'countdown'

export interface BackupStats {
  boards: number
  notes: number
  docs: number
  totalBytes: number
  lastBackupAt: string | null
}

export interface BackupResult {
  ok: boolean
  canceled?: boolean
  path?: string
  bytes?: number
  error?: string
}

export interface RestoreResult {
  ok: boolean
  canceled?: boolean
  restored?: { boards: number; notes: number; docs: number }
  safetyBackupPath?: string
  error?: string
}

export interface WidgetConfig {
  id: string
  type: WidgetType
  title: string
  file: string | null
  dataFile: string
  position: { row: number; col: number }
  x: number
  y: number
  w: number
  h: number
  minW?: number
  minH?: number
}

export interface BoardInfo {
  id: string
  name: string
  description?: string
  updatedAt: string
  widgetCount: number
}

export interface BoardConfig {
  name: string
  description?: string
  template?: string
  locked?: boolean
  createdAt: string
  updatedAt: string
  layout: { columns: number }
  widgets: WidgetConfig[]
}

export interface BoardPreset {
  id: string
  name: string
  description: string
  widgets: WidgetConfig[]
}

export interface FileChangedEvent {
  filePath: string
  event: string
}

export interface WeatherData {
  temperature: number
  description: string
  humidity: number
  wind: number
  forecast: Array<{ date: string; high: number; low: number; description: string }>
}

export interface ElectronAPI {
  ping: () => Promise<string>

  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
  setWindowResizable: (resizable: boolean) => Promise<boolean>
  isWindowResizable: () => Promise<boolean>
  setAlwaysOnTop: (alwaysOnTop: boolean) => Promise<boolean>

  onThemeChanged: (callback: (isDark: boolean) => void) => () => void
  /** Persist the chosen theme so the next cold start paints the right window bg. */
  setNativeTheme: (isDark: boolean) => void

  // Data backup / restore
  getBackupStats: () => Promise<BackupStats>
  exportBackup: () => Promise<BackupResult>
  importBackup: () => Promise<RestoreResult>

  // Notes
  createNote: () => Promise<string>
  createDraftNote: () => Promise<string>
  saveNote: (filename: string, content: string) => Promise<void>
  readNote: (filename: string) => Promise<string>
  listNotes: () => Promise<NoteInfo[]>
  checkNoteExists: (filename: string) => Promise<boolean>
  deleteNote: (filename: string) => Promise<void>
  renameNote: (oldFilename: string, newFilename: string) => Promise<void>
  openNote: (filename: string) => Promise<void>
  getNotesDirectory: () => Promise<string>

  // External file APIs
  openFileDialog: () => Promise<string | null>
  readExternalFile: (absolutePath: string) => Promise<string>
  saveExternalFile: (absolutePath: string, content: string) => Promise<void>
  openExternalFile: (absolutePath: string) => Promise<void>

  // Boards
  listBoards: () => Promise<BoardInfo[]>
  createBoard: (name: string, presetId?: string) => Promise<string>
  readBoardConfig: (boardId: string) => Promise<BoardConfig>
  saveBoardConfig: (boardId: string, config: BoardConfig) => Promise<void>
  readBoardFile: (boardId: string, filename: string) => Promise<string>
  saveBoardFile: (boardId: string, filename: string, content: string) => Promise<void>
  deleteBoard: (boardId: string) => Promise<void>
  listBoardFiles: (boardId: string) => Promise<Array<{ filename: string; size: number; updatedAt: string }>>
  getBoardsDirectory: () => Promise<string>

  // Widget data
  readWidgetData: (boardId: string, dataFile: string) => Promise<unknown>
  saveWidgetData: (boardId: string, dataFile: string, data: unknown) => Promise<void>
  agentUpdateTasks: (boardId: string, payload: unknown) => Promise<void>
  getBoardPresets: () => Promise<BoardPreset[]>
  ensureDefaultBoard: () => Promise<void>
  fetchWeather: (city: string) => Promise<WeatherData>
  fetchRssFeed: (url: string) => Promise<Array<{ title: string; link: string; description: string; pubDate: string; category?: string }>>

  // Shell / Web
  openExternal: (url: string) => Promise<void>
  fetchWebContent: (url: string) => Promise<{ title: string; text: string }>

  // Docs
  listDocs: () => Promise<Array<{ filename: string; relativePath: string; title: string; category: string; size: number; updatedAt: string }>>
  listDocCategories: () => Promise<string[]>
  createDocCategory: (name: string) => Promise<void>
  readDoc: (relativePath: string) => Promise<string>
  saveDoc: (relativePath: string, content: string) => Promise<void>
  deleteDoc: (relativePath: string) => Promise<void>
  getDocsDirectory: () => Promise<string>
  organizeContent: (title: string, content: string, category?: string) => Promise<string>
  archiveArticle: (payload: { title: string; url: string; text: string; images: string[] }) => Promise<string>

  // LLM config
  getLLMConfig: () => Promise<{ endpoint: string; apiKey: string; model: string } | null>
  saveLLMConfig: (config: { endpoint: string; apiKey: string; model: string }) => Promise<void>

  // RSS Agent
  getRssAgentStatus: () => Promise<{ enabled: boolean; lastRun: string; archivedCount: number; intervalMinutes: number }>
  runRssAgentNow: () => Promise<{ archived: number; skipped: number; errors: number }>
  setRssAgentEnabled: (enabled: boolean) => Promise<void>
  onDocsUpdated: (callback: () => void) => () => void

  // File watcher
  onFileChanged: (callback: (data: FileChangedEvent) => void) => () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}
