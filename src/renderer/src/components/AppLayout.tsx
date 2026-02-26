import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useAppStore } from '../stores/app-store'
import Sidebar from './Sidebar'

export default function AppLayout() {
  const { sidebarOpen, initialize } = useAppStore()

  useEffect(() => {
    void initialize()

    // Only set up file watcher in Electron environment
    if (!window.electronAPI) {
      console.warn('Not in Electron environment, file watcher disabled')
      return
    }

    const unsubscribe = window.electronAPI.onFileChanged(() => {
      void useAppStore.getState().fetchNotes()
      void useAppStore.getState().fetchBoards()
    })

    return unsubscribe
  }, [initialize])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#fafafa]">
      {/* Title bar */}
      <header className="drag-region flex h-10 flex-shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/90 px-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <button
            onClick={() => useAppStore.getState().toggleSidebar()}
            className="no-drag flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            title={sidebarOpen ? '收起侧边栏' : '展开侧边栏'}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
              <line x1="6" y1="3.5" x2="6" y2="12.5" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </button>
          <span className="text-sm font-medium text-slate-700">NewMD</span>
        </div>
        <div className="no-drag flex items-center gap-1">
          <button
            onClick={() => window.electronAPI?.minimizeWindow?.()}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            disabled={!window.electronAPI}
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <line x1="2" y1="6" x2="10" y2="6" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </button>
          <button
            onClick={() => window.electronAPI?.maximizeWindow?.()}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            disabled={!window.electronAPI}
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect x="2" y="2" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none" />
            </svg>
          </button>
          <button
            onClick={() => window.electronAPI?.closeWindow?.()}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-100 hover:text-rose-600"
            disabled={!window.electronAPI}
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <line x1="2" y1="2" x2="10" y2="10" stroke="currentColor" strokeWidth="1.2" />
              <line x1="10" y1="2" x2="2" y2="10" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </button>
        </div>
      </header>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && <Sidebar />}
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
