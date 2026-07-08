import { create } from 'zustand'
import type { NoteInfo, BoardInfo } from '../types/board'
import {
  type ThemeMode,
  getStoredMode,
  resolveIsDark,
  applyThemeClass,
  setThemeMode as persistThemeMode,
} from '../utils/theme'

interface AppState {
  sidebarOpen: boolean
  boards: BoardInfo[]
  notes: NoteInfo[]
  activeFile: string | null
  notesDirectory: string
  boardsDirectory: string

  // Theme
  themeMode: ThemeMode
  isDark: boolean
  setThemeMode: (mode: ThemeMode) => void
  toggleTheme: () => void
  syncSystemTheme: () => void

  // Settings panel
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void

  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setBoards: (boards: BoardInfo[]) => void
  setNotes: (notes: NoteInfo[]) => void
  setActiveFile: (file: string | null) => void
  setNotesDirectory: (dir: string) => void
  setBoardsDirectory: (dir: string) => void

  fetchBoards: () => Promise<void>
  fetchNotes: () => Promise<void>
  initialize: () => Promise<void>
}

const initialMode = getStoredMode()

export const useAppStore = create<AppState>((set, get) => ({
  sidebarOpen: true,
  boards: [],
  notes: [],
  activeFile: null,
  notesDirectory: '',
  boardsDirectory: '',

  themeMode: initialMode,
  isDark: resolveIsDark(initialMode),
  setThemeMode: (mode) => {
    const isDark = persistThemeMode(mode)
    set({ themeMode: mode, isDark })
  },
  toggleTheme: () => {
    // Quick light<->dark switch (collapses "system" to an explicit choice).
    const next: ThemeMode = get().isDark ? 'light' : 'dark'
    const isDark = persistThemeMode(next)
    set({ themeMode: next, isDark })
  },
  syncSystemTheme: () => {
    // Called by a matchMedia listener while in "system" mode: re-resolve AND
    // re-apply the html.dark class so a live OS theme switch actually repaints.
    if (get().themeMode === 'system') {
      const isDark = resolveIsDark('system')
      applyThemeClass(isDark)
      set({ isDark })
    }
  },

  settingsOpen: false,
  setSettingsOpen: (open) => set({ settingsOpen: open }),

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setBoards: (boards) => set({ boards }),
  setNotes: (notes) => set({ notes }),
  setActiveFile: (file) => set({ activeFile: file }),
  setNotesDirectory: (dir) => set({ notesDirectory: dir }),
  setBoardsDirectory: (dir) => set({ boardsDirectory: dir }),

  fetchBoards: async () => {
    try {
      if (!window.electronAPI) {
        console.warn('Not in Electron environment, using mock data')
        return
      }
      const boards = await window.electronAPI.listBoards()
      set({ boards })
    } catch (error) {
      console.error('Failed to fetch boards:', error)
    }
  },

  fetchNotes: async () => {
    try {
      if (!window.electronAPI) {
        console.warn('Not in Electron environment, cannot fetch files')
        set({ notes: [] })
        return
      }
      const notes = await window.electronAPI.listNotes()
      set({ notes })
    } catch (error) {
      console.error('Failed to fetch notes:', error)
    }
  },

  initialize: async () => {
    try {
      // Check if running in Electron environment
      if (!window.electronAPI) {
        console.warn('Not in Electron environment, skipping initialization')
        set({
          notesDirectory: '/mock/notes',
          boardsDirectory: '/mock/boards',
          notes: [],
          boards: []
        })
        return
      }

      const [notesDir, boardsDir, notes, boards] = await Promise.all([
        window.electronAPI.getNotesDirectory(),
        window.electronAPI.getBoardsDirectory(),
        window.electronAPI.listNotes(),
        window.electronAPI.listBoards(),
      ])
      set({ notesDirectory: notesDir, boardsDirectory: boardsDir, notes, boards })
    } catch (error) {
      console.error('Failed to initialize app store:', error)
    }
  },
}))
