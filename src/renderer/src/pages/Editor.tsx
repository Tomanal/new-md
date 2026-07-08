import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import MilkdownEditor from '../components/MilkdownEditor'
import { useAutoSave } from '../hooks/useAutoSave'
import { useAppStore } from '../stores/app-store'
import { formatTime } from '../utils/format'
import { Save, ExternalLink } from 'lucide-react'
import SaveStatusIndicator from '../components/SaveStatusIndicator'
import { toast } from '../components/Toast'
import { addRecentFile } from './StandaloneEditor'
import '../styles/milkdown-minimal.css'

export const Editor: React.FC = () => {
  const { filePath } = useParams<{ filePath: string }>()
  const noteId = filePath ? decodeURIComponent(filePath) : undefined

  const [content, setContent] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const handleSave = useCallback(
    async (data: string, filename?: string): Promise<string> => {
      // Check if we're in Electron environment
      if (!window.electronAPI) {
        console.warn('[Browser] Cannot save to filesystem in browser mode')
        toast.warning('浏览器模式下无法保存文件', 2000)
        return filename || 'unsaved.md'
      }

      try {
        const target = filename || (await window.electronAPI.createDraftNote())
        await window.electronAPI.saveNote(target, data)
        // Refresh file list in sidebar
        await useAppStore.getState().fetchNotes()
        return target
      } catch (error) {
        console.error('Failed to save file:', error)
        toast.error('保存文件失败')
        throw error
      }
    },
    []
  )

  const { saveStatus, lastSavedAt, currentFilename, triggerSave } = useAutoSave({
    content,
    filename: noteId || null,
    onSave: handleSave,
    debounceMs: 2000, // 增加到 2 秒，减少频繁保存
    intervalMs: 30000, // 增加到 30 秒
  })

  useEffect(() => {
    const bootstrap = async () => {
      // Reset all state when file changes
      setError(null)
      setIsLoading(true)

      if (!noteId) {
        // New file - clear content immediately
        setContent('')
        setIsLoading(false)
        return
      }

      try {
        // Check if we're in Electron environment
        if (!window.electronAPI) {
          console.warn('[Browser] Cannot read from filesystem in browser mode')
          // Load empty content in browser mode
          const emptyContent = '# ' + (noteId?.replace('.md', '') || '未命名文档') + '\n\n'
          setContent(emptyContent)
          setIsLoading(false)
          return
        }

        // Load file content
        const data = await window.electronAPI.readNote(noteId)
        setContent(data)
        addRecentFile(noteId, noteId.replace(/\.md$/i, ''), false)
        setIsLoading(false)
      } catch (loadError) {
        const errorMsg = '加载文件失败'
        setError(errorMsg)
        toast.error(errorMsg)
        console.error('Failed to load file:', loadError)
        setIsLoading(false)
      }
    }

    void bootstrap()
  }, [noteId])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S or Cmd+S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        void triggerSave()
        toast.success('已保存文档', 1500)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [triggerSave])

  // Listen for external file changes
  useEffect(() => {
    // Skip file watcher in browser environment
    if (!window.electronAPI) {
      return
    }

    const unsubscribe = window.electronAPI.onFileChanged((data) => {
      const fn = currentFilename || noteId
      if (fn && data.filePath.endsWith(fn) && data.event === 'change') {
        // Only reload if we don't have unsaved changes
        if (saveStatus === 'saved') {
          void window.electronAPI.readNote(fn).then((data) => {
            setContent(data)
          })
        }
      }
    })
    return unsubscribe
  }, [currentFilename, noteId, saveStatus])

  const handleOpenInWindow = useCallback(async () => {
    if (!window.electronAPI) {
      toast.warning('仅在 Electron 中支持独立窗口', 2000)
      return
    }
    try {
      // 如果没有文件名，先保存得到文件名
      let fn = currentFilename || noteId
      if (!fn) {
        fn = await handleSave(content)
      }
      if (fn) {
        await window.electronAPI.openNote(fn)
      }
    } catch (error) {
      console.error('Failed to open in window:', error)
      toast.error('打开独立窗口失败')
    }
  }, [currentFilename, noteId, content, handleSave])

  const wordCount = content
    ? content.replace(/\s+/g, ' ').trim().split(/\s+/).filter(Boolean).length
    : 0

  const charCount = content ? content.length : 0

  const displayName = (currentFilename || noteId || '新建笔记').replace('.md', '')

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-sm text-slate-500 dark:text-slate-400">加载中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-sm text-rose-600 dark:text-rose-400">{error}</div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* Modern Editor Header */}
      <div className="flex flex-shrink-0 items-center justify-between border-b border-slate-200/60 bg-gradient-to-r from-white to-slate-50/30 px-5 py-3 backdrop-blur-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-800/40">
        <div className="flex items-center gap-4">
          <h2 className="text-base font-semibold text-slate-800 tracking-tight dark:text-slate-100">{displayName}</h2>
          <SaveStatusIndicator status={saveStatus} lastSaved={lastSavedAt || undefined} />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void triggerSave()}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:bg-blue-50 hover:text-blue-600 active:scale-95 dark:text-slate-300 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
            title="保存 (Ctrl+S)"
          >
            <Save size={14} />
            <span>保存</span>
          </button>
          <button
            onClick={() => void handleOpenInWindow()}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            title="在独立窗口打开"
          >
            <ExternalLink size={14} />
            <span>弹出</span>
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MilkdownEditor
          value={content}
          onChange={setContent}
        />
      </div>

      {/* Modern Editor Footer */}
      <div className="flex flex-shrink-0 items-center justify-between border-t border-slate-200/60 bg-gradient-to-r from-slate-50/50 to-white px-5 py-2 backdrop-blur-sm dark:border-slate-800 dark:from-slate-800/40 dark:to-slate-900">
        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium">{charCount.toLocaleString()} 字符</span>
          <span className="text-slate-300 dark:text-slate-600">·</span>
          <span className="font-medium">{wordCount.toLocaleString()} 词</span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {lastSavedAt ? `💾 ${formatTime(lastSavedAt)}` : '未保存'}
        </span>
      </div>
    </div>
  )
}

export default Editor
