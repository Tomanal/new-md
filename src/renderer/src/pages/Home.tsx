import { useState, useEffect, useCallback } from 'react'
import GridLayout from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'

// 引入组件
import { CalendarWidget } from '../components/CalendarWidget'
import { TodoWidget } from '../components/TodoWidget'

interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date
  size: number
}

// 默认布局配置
const defaultLayout = [
  { i: 'notes', x: 0, y: 0, w: 8, h: 10, minW: 4, minH: 5 },
  { i: 'calendar', x: 8, y: 0, w: 4, h: 5, minW: 3, minH: 4 },
  { i: 'todo', x: 8, y: 5, w: 4, h: 5, minW: 3, minH: 4 },
]

function Home() {
  const [notes, setNotes] = useState<NoteInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [layout, setLayout] = useState(defaultLayout)

  // 加载笔记列表
  const loadNotes = useCallback(async () => {
    try {
      const noteList = await window.electronAPI.listNotes()
      setNotes(noteList)
    } catch (error) {
      console.error('Failed to load notes:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadNotes()
    const interval = setInterval(loadNotes, 5000)
    return () => clearInterval(interval)
  }, [loadNotes])

  const handleCreateNote = async () => {
    setCreating(true)
    try {
      await window.electronAPI.createNote()
      await loadNotes()
    } catch (error) {
      console.error('Failed to create note:', error)
      alert('创建笔记失败')
    } finally {
      setCreating(false)
    }
  }

  const handleOpenNote = async (filename: string) => {
    try {
      await window.electronAPI.openNote(filename)
    } catch (error) {
      console.error('Failed to open note:', error)
      alert('打开笔记失败')
    }
  }

  const handleDeleteNote = async (filename: string) => {
    if (!confirm(`确定要删除笔记 "${filename}" 吗？`)) return
    try {
      await window.electronAPI.deleteNote(filename)
      await loadNotes()
    } catch (error) {
      console.error('Failed to delete note:', error)
      alert('删除失败')
    }
  }

  // 过滤笔记
  const filteredNotes = notes.filter(note =>
    note.title.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // 格式化
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // 布局变化时保存
  const onLayoutChange = (newLayout: any) => {
    setLayout(newLayout)
    // 可以保存到本地存储
    localStorage.setItem('dashboard-layout', JSON.stringify(newLayout))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* 顶部导航栏 */}
      <header className="bg-slate-800/50 backdrop-blur-lg border-b border-slate-700/50 sticky top-0 z-50">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                NewMD
              </h1>
              <p className="text-xs text-slate-400">智能看板笔记</p>
            </div>
          </div>

          <button
            onClick={handleCreateNote}
            disabled={creating}
            className="group flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-medium shadow-lg shadow-emerald-500/20 transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <svg className="w-5 h-5 group-hover:rotate-90 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>{creating ? '创建中...' : '新建笔记'}</span>
          </button>
        </div>
      </header>

      {/* 可拖拽看板 */}
      <main className="p-6 h-[calc(100vh-80px)]">
        <GridLayout
          className="layout"
          layout={layout}
          cols={12}
          rowHeight={60}
          width={1200}
          onLayoutChange={onLayoutChange}
          draggableHandle=".drag-handle"
          margin={[16, 16]}
          containerPadding={[0, 0]}
        >
          {/* 笔记列表模块 */}
          <div key="notes" className="bg-slate-800/50 backdrop-blur rounded-2xl border border-slate-700/50 overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50 drag-handle cursor-move">
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <h2 className="font-semibold text-slate-200">笔记列表</h2>
                <span className="px-2 py-0.5 bg-slate-700/50 rounded-full text-xs text-slate-400">
                  {notes.length}
                </span>
              </div>
              <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </div>

            <div className="p-4 h-[calc(100%-65px)] overflow-auto">
              {/* 搜索 */}
              <div className="relative mb-4">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="搜索笔记..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/50 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>

              {/* 笔记列表 */}
              {loading ? (
                <div className="flex items-center justify-center h-40">
                  <div className="w-8 h-8 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-slate-500">
                  <svg className="w-16 h-16 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-sm">还没有笔记</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredNotes.map((note) => (
                    <div
                      key={note.filename}
                      onClick={() => handleOpenNote(note.filename)}
                      className="group flex items-center gap-3 p-3 bg-slate-700/30 hover:bg-slate-700/50 rounded-xl cursor-pointer transition-all border border-transparent hover:border-slate-600"
                    >
                      <div className="w-10 h-10 bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-slate-200 truncate group-hover:text-emerald-400 transition-colors">
                          {note.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatDate(note.updatedAt)} · {formatSize(note.size)}
                        </p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteNote(note.filename)
                        }}
                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 日历模块 */}
          <div key="calendar" className="bg-slate-800/50 backdrop-blur rounded-2xl border border-slate-700/50 overflow-hidden shadow-xl">
            <div className="px-5 py-4 h-full">
              <CalendarWidget />
            </div>
          </div>

          {/* 待办事项模块 */}
          <div key="todo" className="bg-slate-800/50 backdrop-blur rounded-2xl border border-slate-700/50 overflow-hidden shadow-xl">
            <div className="px-5 py-4 h-full">
              <TodoWidget />
            </div>
          </div>
        </GridLayout>
      </main>
    </div>
  )
}

export default Home
