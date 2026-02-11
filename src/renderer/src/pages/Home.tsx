import { useState, useEffect, useCallback } from 'react'
import { CalendarWidget } from '../components/CalendarWidget'
import { TodoWidget } from '../components/TodoWidget'

interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date
  size: number
}

function Home() {
  const [notes, setNotes] = useState<NoteInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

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

    // 定时刷新列表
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
    if (!confirm(`确定要删除笔记 "${filename}" 吗？`)) {
      return
    }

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

  // 格式化文件大小
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  // 格式化日期
  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="flex flex-col h-full p-6 bg-gray-50">
      {/* 头部 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">NewMD 看板</h1>
          <p className="text-sm text-gray-500 mt-1">
            共 {notes.length} 篇笔记
          </p>
        </div>

        <button
          onClick={handleCreateNote}
          disabled={creating}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          <span>+</span>
          <span>{creating ? '创建中...' : '新建笔记'}</span>
        </button>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 grid grid-cols-12 gap-6 overflow-hidden">
        {/* 左侧：笔记列表 */}
        <div className="col-span-8 flex flex-col bg-white rounded-lg shadow p-4">
          <div className="mb-4">
            <input
              type="text"
              placeholder="搜索笔记..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-gray-500">加载中...</div>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
              <div className="text-6xl mb-4">📝</div>
              <p className="text-lg">还没有笔记</p>
              <p className="text-sm mt-2">点击上方按钮创建第一篇笔记</p>
            </div>
          ) : (
            <div className="flex-1 overflow-auto">
              <div className="grid grid-cols-1 gap-3">
                {filteredNotes.map((note) => (
                  <div
                    key={note.filename}
                    onClick={() => handleOpenNote(note.filename)}
                    className="p-4 rounded-lg border border-gray-200 hover:shadow-md hover:border-green-300 transition-all cursor-pointer group bg-gray-50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-800 truncate group-hover:text-green-600 transition-colors">
                          {note.title}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(note.updatedAt)} · {formatSize(note.size)}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteNote(note.filename)
                        }}
                        className="ml-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                        title="删除笔记"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 右侧：小部件 */}
        <div className="col-span-4 flex flex-col gap-4">
          <CalendarWidget />
          <TodoWidget />
        </div>
      </div>
    </div>
  )
}

export default Home
