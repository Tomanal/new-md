import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import MilkdownEditor from '../components/MilkdownEditor'
import { useAutoSave } from '../hooks/useAutoSave'
import { Save, FilePlus } from 'lucide-react'
import SaveStatusIndicator from '../components/SaveStatusIndicator'
import { toast } from '../components/Toast'
import '../styles/milkdown-minimal.css'

const RECENT_FILES_KEY = 'newmd_recent_files'

export interface RecentFile {
  path: string
  name: string
  isExternal: boolean
  accessedAt: number
}

export function addRecentFile(path: string, name: string, isExternal: boolean): void {
  try {
    const existing: RecentFile[] = JSON.parse(localStorage.getItem(RECENT_FILES_KEY) || '[]')
    const filtered = existing.filter(f => f.path !== path)
    const updated = [{ path, name, isExternal, accessedAt: Date.now() }, ...filtered].slice(0, 15)
    localStorage.setItem(RECENT_FILES_KEY, JSON.stringify(updated))
  } catch {
    // ignore
  }
}

export function getRecentFiles(): RecentFile[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_FILES_KEY) || '[]')
  } catch {
    return []
  }
}

/**
 * 独立编辑器窗口 - 无侧边栏，只有纯编辑器
 * 通过 ExternalLink 按钮弹出
 * 支持内部文件 (noteId) 和外部文件 (ext:/absolute/path)
 */
export const StandaloneEditor: React.FC = () => {
  const { filePath } = useParams<{ filePath: string }>()
  const rawId = filePath ? decodeURIComponent(filePath) : undefined
  const isExternal = rawId?.startsWith('ext:') ?? false
  const actualPath = isExternal ? rawId!.slice(4) : rawId
  const displayName = actualPath
    ? actualPath.split(/[/\\]/).pop()?.replace(/\.md$/i, '') ?? actualPath
    : '新建笔记'

  const [content, setContent] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  // Save handler differs for internal vs external
  const handleSave = useCallback(
    async (data: string, filename?: string): Promise<string> => {
      if (!window.electronAPI) return filename || 'unsaved.md'
      if (isExternal && actualPath) {
        await window.electronAPI.saveExternalFile(actualPath, data)
        return actualPath
      }
      const target = filename || (await window.electronAPI.createDraftNote())
      await window.electronAPI.saveNote(target, data)
      return target
    },
    [isExternal, actualPath]
  )

  const { saveStatus, lastSavedAt, currentFilename, triggerSave } = useAutoSave({
    content,
    filename: isExternal ? actualPath || null : (actualPath || null),
    onSave: handleSave,
    debounceMs: 2000,
    intervalMs: 30000,
  })

  useEffect(() => {
    const bootstrap = async () => {
      setIsLoading(true)
      if (!window.electronAPI) {
        setContent('')
        setIsLoading(false)
        return
      }
      try {
        if (isExternal && actualPath) {
          const data = await window.electronAPI.readExternalFile(actualPath)
          setContent(data)
          addRecentFile(actualPath, displayName, true)
        } else if (actualPath) {
          const data = await window.electronAPI.readNote(actualPath)
          setContent(data)
          addRecentFile(actualPath, displayName, false)
        } else {
          setContent('')
        }
      } catch {
        toast.error('加载文件失败')
      } finally {
        setIsLoading(false)
      }
    }
    void bootstrap()
  }, [actualPath, isExternal, displayName])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        void triggerSave()
        toast.success('已保存', 1500)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [triggerSave])

  const handleNewNote = useCallback(async () => {
    if (!window.electronAPI) return
    try {
      // createNote creates a draft AND opens a new standalone window
      await window.electronAPI.createNote()
    } catch {
      toast.error('创建笔记失败')
    }
  }, [])

  const shownName = (currentFilename
    ? currentFilename.split(/[/\\]/).pop()?.replace(/\.md$/i, '') ?? currentFilename
    : displayName)

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-slate-950">
        <div className="text-sm text-slate-500 dark:text-slate-400">加载中...</div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col bg-white dark:bg-slate-950">
      {/* 极简标题栏 */}
      <div
        className="flex flex-shrink-0 items-center justify-between border-b border-slate-200/60 px-4 py-2 dark:border-slate-800"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <span className="text-sm font-medium text-slate-700 truncate dark:text-slate-300">{shownName}</span>
        <div
          className="flex items-center gap-2"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <SaveStatusIndicator status={saveStatus} lastSaved={lastSavedAt || undefined} />
          <button
            onClick={() => void handleNewNote()}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            title="新建笔记"
          >
            <FilePlus size={13} />
            <span>新建</span>
          </button>
          <button
            onClick={() => void triggerSave()}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            title="保存 (Ctrl+S)"
          >
            <Save size={13} />
          </button>
        </div>
      </div>

      {/* 编辑器 */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MilkdownEditor value={content} onChange={setContent} />
      </div>
    </div>
  )
}

export default StandaloneEditor
