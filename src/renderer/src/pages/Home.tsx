import { useState, useEffect, useCallback, useRef } from 'react'
import GridLayout from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'

import { CalendarWidget } from '../components/CalendarWidget'
import { TodoWidget } from '../components/TodoWidget'

interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date
  size: number
}

interface WidgetItem {
  i: string
  x: number
  y: number
  w: number
  h: number
  minW?: number
  minH?: number
  maxW?: number
  maxH?: number
  type: 'notes' | 'calendar' | 'todo' | 'stats' | 'quick'
}

// 默认布局
const defaultLayout: WidgetItem[] = [
  { i: 'notes', x: 0, y: 0, w: 8, h: 12, minW: 4, minH: 6, type: 'notes' },
  { i: 'calendar', x: 8, y: 0, w: 4, h: 6, minW: 3, minH: 4, type: 'calendar' },
  { i: 'todo', x: 8, y: 6, w: 4, h: 6, minW: 3, minH: 4, type: 'todo' },
]

// 可用组件类型
const widgetTypes = [
  { type: 'notes', name: '笔记列表', icon: '📝' },
  { type: 'calendar', name: '日历', icon: '📅' },
  { type: 'todo', name: '待办事项', icon: '✅' },
  { type: 'stats', name: '统计', icon: '📊' },
  { type: 'quick', name: '快捷操作', icon: '⚡' },
]

function Home() {
  const [notes, setNotes] = useState<NoteInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [layout, setLayout] = useState<WidgetItem[]>(defaultLayout)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false })
  const [activeWidget, setActiveWidget] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // 加载笔记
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

  // 创建笔记
  const handleCreateNote = async () => {
    setCreating(true)
    try {
      await window.electronAPI.createNote()
      await loadNotes()
    } catch (error) {
      console.error('Failed to create note:', error)
      alert('创建笔记失败，请重试')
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

  // 右键菜单
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, visible: true })
  }

  // 关闭右键菜单
  useEffect(() => {
    const handleClick = () => setContextMenu(prev => ({ ...prev, visible: false }))
    window.addEventListener('click', handleClick)
    return () => window.removeEventListener('click', handleClick)
  }, [])

  // 添加组件
  const addWidget = (type: string) => {
    const id = `${type}-${Date.now()}`
    const newWidget: WidgetItem = {
      i: id,
      x: 0,
      y: Infinity, // 放在最下面
      w: 4,
      h: 6,
      minW: 3,
      minH: 4,
      type: type as any,
    }
    setLayout([...layout, newWidget])
    setContextMenu(prev => ({ ...prev, visible: false }))
  }

  // 删除组件
  const removeWidget = (id: string) => {
    setLayout(layout.filter(w => w.i !== id))
  }

  // 调整大小
  const resizeWidget = (id: string, deltaW: number, deltaH: number) => {
    setLayout(layout.map(w => {
      if (w.i === id) {
        return { ...w, w: Math.max(w.minW || 2, w.w + deltaW), h: Math.max(w.minH || 2, w.h + deltaH) }
      }
      return w
    }))
  }

  // 布局变化
  const onLayoutChange = (newLayout: any) => {
    setLayout(newLayout.map((l: any) => ({
      ...l,
      type: layout.find(w => w.i === l.i)?.type || 'notes'
    })))
  }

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

  // 渲染组件内容
  const renderWidget = (widget: WidgetItem) => {
    switch (widget.type) {
      case 'notes':
        return <NotesWidget
          notes={notes}
          loading={loading}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          onOpen={handleOpenNote}
          onDelete={handleDeleteNote}
          formatDate={formatDate}
          formatSize={formatSize}
        />
      case 'calendar':
        return <CalendarWidget />
      case 'todo':
        return <TodoWidget />
      case 'stats':
        return <StatsWidget notes={notes} />
      case 'quick':
        return <QuickActionsWidget onCreateNote={handleCreateNote} creating={creating} />
      default:
        return null
    }
  }

  const filteredNotes = notes.filter(note =>
    note.title.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div
      ref={containerRef}
      className="h-screen w-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-200 overflow-hidden flex flex-col"
      onContextMenu={handleContextMenu}
    >
      {/* 自定义标题栏 */}
      <header className="h-14 bg-slate-900/80 backdrop-blur border-b border-slate-800 flex items-center justify-between px-4 drag-region">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-cyan-500 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h1 className="font-bold text-slate-100">NewMD</h1>
            <p className="text-xs text-slate-500">智能看板笔记</p>
          </div>
        </div>

        <div className="flex items-center gap-2 no-drag">
          <button
            onClick={handleCreateNote}
            disabled={creating}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {creating ? '创建中...' : '新建笔记'}
          </button>
        </div>

        {/* 窗口控制按钮 */}
        <div className="flex items-center gap-1 no-drag">
          <button
            onClick={() => window.electronAPI.minimizeWindow?.()}
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          <button
            onClick={() => window.electronAPI.maximizeWindow?.()}
            className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </button>
          <button
            onClick={() => window.electronAPI.closeWindow?.()}
            className="p-2 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </header>

      {/* 看板区域 - 固定尺寸 */}
      <main className="flex-1 p-4 overflow-auto">
        <div className="w-[1360px] h-[800px] mx-auto bg-slate-900/30 rounded-2xl border border-slate-800/50 p-4">
          <GridLayout
            className="layout"
            layout={layout}
            cols={12}
            rowHeight={60}
            width={1320}
            onLayoutChange={onLayoutChange}
            draggableHandle=".drag-handle"
            margin={[12, 12]}
            containerPadding={[0, 0]}
            isResizable={true}
            isDraggable={true}
          >
            {layout.map((widget) => (
              <div
                key={widget.i}
                className="bg-slate-800/80 backdrop-blur rounded-xl border border-slate-700/50 overflow-hidden flex flex-col group"
                onMouseEnter={() => setActiveWidget(widget.i)}
                onMouseLeave={() => setActiveWidget(null)}
              >
                {/* 组件头部 */}
                <div className="flex items-center justify-between px-3 py-2 bg-slate-800 border-b border-slate-700/50 drag-handle cursor-move">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    {widgetTypes.find(t => t.type === widget.type)?.name}
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => resizeWidget(widget.i, -1, 0)}
                      className="p-1 hover:bg-slate-700 rounded text-xs"
                      title="减小宽度"
                    >
                      ←
                    </button>
                    <button
                      onClick={() => resizeWidget(widget.i, 1, 0)}
                      className="p-1 hover:bg-slate-700 rounded text-xs"
                      title="增加宽度"
                    >
                      →
                    </button>
                    <button
                      onClick={() => resizeWidget(widget.i, 0, -1)}
                      className="p-1 hover:bg-slate-700 rounded text-xs"
                      title="减小高度"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => resizeWidget(widget.i, 0, 1)}
                      className="p-1 hover:bg-slate-700 rounded text-xs"
                      title="增加高度"
                    >
                      ↓
                    </button>
                    <button
                      onClick={() => removeWidget(widget.i)}
                      className="p-1 hover:bg-red-500/20 hover:text-red-400 rounded text-xs ml-1"
                      title="删除组件"
                    >
                      ×
                    </button>
                  </div>
                </div>
                {/* 组件内容 */}
                <div className="flex-1 overflow-auto p-3">
                  {renderWidget(widget)}
                </div>
              </div>
            ))}
          </GridLayout>
        </div>
      </main>

      {/* 右键菜单 */}
      {contextMenu.visible && (
        <div
          className="fixed bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-2 z-50 min-w-[160px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <div className="px-3 py-1 text-xs text-slate-500 border-b border-slate-700 mb-1">
            添加组件
          </div>
          {widgetTypes.map(({ type, name, icon }) => (
            <button
              key={type}
              onClick={() => addWidget(type)}
              className="w-full px-4 py-2 text-left text-sm hover:bg-slate-700 flex items-center gap-2 transition-colors"
            >
              <span>{icon}</span>
              <span>{name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// 笔记列表组件
function NotesWidget({
  notes,
  loading,
  searchTerm,
  setSearchTerm,
  onOpen,
  onDelete,
  formatDate,
  formatSize
}: any) {
  const filteredNotes = notes.filter((note: NoteInfo) =>
    note.title.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="h-full flex flex-col">
      <div className="relative mb-3">
        <input
          type="text"
          placeholder="搜索笔记..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-3 py-2 bg-slate-900/50 border border-slate-700 rounded-lg text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
        />
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
          <svg className="w-12 h-12 mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-sm">还没有笔记</p>
        </div>
      ) : (
        <div className="flex-1 overflow-auto space-y-2">
          {filteredNotes.map((note: NoteInfo) => (
            <div
              key={note.filename}
              onClick={() => onOpen(note.filename)}
              className="group flex items-center gap-3 p-2.5 bg-slate-700/30 hover:bg-slate-700/50 rounded-lg cursor-pointer transition-all"
            >
              <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium text-slate-200 truncate group-hover:text-emerald-400">
                  {note.title}
                </h4>
                <p className="text-xs text-slate-500">
                  {formatDate(note.updatedAt)} · {formatSize(note.size)}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(note.filename); }}
                className="p-1.5 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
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
  )
}

// 统计组件
function StatsWidget({ notes }: { notes: NoteInfo[] }) {
  const totalNotes = notes.length
  const totalSize = notes.reduce((acc, n) => acc + n.size, 0)

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="bg-slate-700/30 rounded-lg p-3 text-center">
        <div className="text-2xl font-bold text-emerald-400">{totalNotes}</div>
        <div className="text-xs text-slate-500">笔记总数</div>
      </div>
      <div className="bg-slate-700/30 rounded-lg p-3 text-center">
        <div className="text-2xl font-bold text-cyan-400">
          {totalSize > 1024 * 1024
            ? (totalSize / (1024 * 1024)).toFixed(1) + ' MB'
            : (totalSize / 1024).toFixed(1) + ' KB'}
        </div>
        <div className="text-xs text-slate-500">总大小</div>
      </div>
      <div className="bg-slate-700/30 rounded-lg p-3 text-center">
        <div className="text-2xl font-bold text-purple-400">
          {notes.filter(n => new Date(n.updatedAt).toDateString() === new Date().toDateString()).length}
        </div>
        <div className="text-xs text-slate-500">今日更新</div>
      </div>
      <div className="bg-slate-700/30 rounded-lg p-3 text-center">
        <div className="text-2xl font-bold text-amber-400">
          {notes.length > 0
            ? Math.max(...notes.map(n => new Date(n.updatedAt).getTime()))
              ? '刚刚'
              : '-'
            : '-'}
        </div>
        <div className="text-xs text-slate-500">最后更新</div>
      </div>
    </div>
  )
}

// 快捷操作组件
function QuickActionsWidget({ onCreateNote, creating }: { onCreateNote: () => void, creating: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        onClick={onCreateNote}
        disabled={creating}
        className="p-3 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-lg text-emerald-400 transition-colors flex flex-col items-center gap-1"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        <span className="text-xs">新建笔记</span>
      </button>
      <button className="p-3 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/30 rounded-lg text-cyan-400 transition-colors flex flex-col items-center gap-1">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <span className="text-xs">导入</span>
      </button>
      <button className="p-3 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-lg text-purple-400 transition-colors flex flex-col items-center gap-1">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="text-xs">今天</span>
      </button>
      <button className="p-3 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-lg text-amber-400 transition-colors flex flex-col items-center gap-1">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="text-xs">设置</span>
      </button>
    </div>
  )
}

export default Home
