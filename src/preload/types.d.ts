export interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date
  size: number
}

export interface ElectronAPI {
  // 基础通信
  ping: () => Promise<string>

  // 窗口控制
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void

  // 主题相关
  onThemeChanged: (callback: (isDark: boolean) => void) => () => void

  // 笔记相关
  createNote: () => Promise<string>
  saveNote: (filename: string, content: string) => Promise<void>
  readNote: (filename: string) => Promise<string>
  listNotes: () => Promise<NoteInfo[]>
  checkNoteExists: (filename: string) => Promise<boolean>
  deleteNote: (filename: string) => Promise<void>
  openNote: (filename: string) => Promise<void>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}
