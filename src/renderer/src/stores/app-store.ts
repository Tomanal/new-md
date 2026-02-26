import { create } from 'zustand'
import type { NoteInfo, BoardInfo } from '../types/board'

interface AppState {
  sidebarOpen: boolean
  boards: BoardInfo[]
  notes: NoteInfo[]
  activeFile: string | null
  notesDirectory: string
  boardsDirectory: string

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

export const useAppStore = create<AppState>((set) => ({
  sidebarOpen: true,
  boards: [],
  notes: [],
  activeFile: null,
  notesDirectory: '',
  boardsDirectory: '',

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
