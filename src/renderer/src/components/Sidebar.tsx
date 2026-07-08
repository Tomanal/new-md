import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppStore } from '../stores/app-store'
import { formatDateTime, formatBytes } from '../utils/format'
import { FolderOpen, FileText, Plus, LayoutDashboard, ChevronDown, ChevronRight, Trash2, Edit2, FolderInput, Clock, BookOpen, Sparkles, Folder, X, Settings, Sun, Moon } from 'lucide-react'
import RenameModal from './RenameModal'
import BoardPresetPicker from './BoardPresetPicker'
import { toast } from './Toast'
import { getRecentFiles, type RecentFile } from '../pages/StandaloneEditor'

interface DocData {
  filename: string; relativePath: string; title: string; category: string; size: number; updatedAt: string
}

/** Recursive tree node for doc categories */
function DocTreeNode({ name, fullPath, docs, categories, expandedCategories, setExpandedCategories, onDelete, depth }: {
  name: string
  fullPath: string
  docs: DocData[]
  categories: string[]
  expandedCategories: Set<string>
  setExpandedCategories: (s: Set<string>) => void
  onDelete: () => void
  depth: number
}) {
  const isExpanded = expandedCategories.has(fullPath)
  // 直接属于此目录的文档
  const directDocs = docs.filter(d => d.category === fullPath)
  // 直接子目录（下一级）
  const childDirs = categories.filter(c => {
    if (!c.startsWith(fullPath + '/')) return false
    const rest = c.slice(fullPath.length + 1)
    return !rest.includes('/') // 只取直接子目录
  })
  const totalDocs = docs.filter(d => d.category === fullPath || d.category.startsWith(fullPath + '/')).length

  return (
    <div>
      <button
        onClick={() => {
          const next = new Set(expandedCategories)
          if (isExpanded) next.delete(fullPath); else next.add(fullPath)
          setExpandedCategories(next)
        }}
        className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-slate-500 hover:bg-emerald-50/50 transition-colors dark:text-slate-400 dark:hover:bg-slate-800/60"
        style={{ paddingLeft: `${depth * 12 + 10}px` }}
      >
        {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        <Folder size={12} className="text-emerald-400" />
        <span className="font-medium truncate">{name}</span>
        {totalDocs > 0 && (
          <span className="ml-auto flex-shrink-0 text-[10px] text-slate-400">{totalDocs}</span>
        )}
      </button>
      {isExpanded && (
        <div>
          {/* 子目录 */}
          {childDirs.map(child => (
            <DocTreeNode
              key={child}
              name={child.split('/').pop() || child}
              fullPath={child}
              docs={docs}
              categories={categories}
              expandedCategories={expandedCategories}
              setExpandedCategories={setExpandedCategories}
              onDelete={onDelete}
              depth={depth + 1}
            />
          ))}
          {/* 此目录下的文档 */}
          {directDocs.map(doc => (
            <div key={doc.relativePath} style={{ paddingLeft: `${(depth + 1) * 12 + 4}px` }}>
              <DocItem doc={doc} onDelete={onDelete} />
            </div>
          ))}
          {childDirs.length === 0 && directDocs.length === 0 && (
            <div className="text-[10px] text-slate-300 dark:text-slate-600" style={{ paddingLeft: `${(depth + 1) * 12 + 10}px` }}>空目录</div>
          )}
        </div>
      )}
    </div>
  )
}

/** Doc tree with nested categories */
function DocTree({ docs, categories, expandedCategories, setExpandedCategories, onDelete }: {
  docs: DocData[]
  categories: string[]
  expandedCategories: Set<string>
  setExpandedCategories: (s: Set<string>) => void
  onDelete: () => void
}) {
  // 根级文档（没有分类的）
  const rootDocs = docs.filter(d => !d.category)
  // 根级目录（不包含 / 的）
  const rootDirs = categories.filter(c => !c.includes('/'))

  return (
    <>
      {rootDocs.map(doc => (
        <DocItem key={doc.relativePath} doc={doc} onDelete={onDelete} />
      ))}
      {rootDirs.map(dir => (
        <DocTreeNode
          key={dir}
          name={dir}
          fullPath={dir}
          docs={docs}
          categories={categories}
          expandedCategories={expandedCategories}
          setExpandedCategories={setExpandedCategories}
          onDelete={onDelete}
          depth={0}
        />
      ))}
    </>
  )
}

/** Single doc item in the sidebar */
function DocItem({ doc, onDelete }: {
  doc: { filename: string; relativePath: string; title: string; size: number; updatedAt: string }
  onDelete: () => void
}) {
  return (
    <div
      className="group flex items-center gap-2 rounded-lg px-2.5 py-1.5 cursor-pointer text-slate-600 hover:bg-emerald-50/60 transition-colors dark:text-slate-300 dark:hover:bg-slate-800/60"
      onClick={() => {
        if (window.electronAPI?.getDocsDirectory) {
          window.electronAPI.getDocsDirectory().then((dir) => {
            const sep = dir.includes('\\') ? '\\' : '/'
            const fullPath = `${dir}${sep}${doc.relativePath.replace(/\//g, sep)}`
            void window.electronAPI?.openExternalFile(fullPath)
          }).catch(() => {})
        }
      }}
    >
      <BookOpen size={13} className="flex-shrink-0 text-emerald-500 dark:text-emerald-400" />
      <div className="min-w-0 flex-1 truncate">
        <div className="truncate text-sm">{doc.title}</div>
        <div className="text-[10px] text-slate-400">{formatDateTime(doc.updatedAt)} · {formatBytes(doc.size)}</div>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          if (window.confirm(`确认删除文档 ${doc.filename}？`)) {
            window.electronAPI?.deleteDoc(doc.relativePath).then(() => {
              onDelete()
            }).catch(() => {})
          }
        }}
        className="ml-auto hidden flex-shrink-0 h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-rose-500 group-hover:flex dark:hover:text-rose-400"
      >
        <Trash2 size={12} />
      </button>
    </div>
  )
}

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { boards, notes, notesDirectory, isDark } = useAppStore()
  const [boardsExpanded, setBoardsExpanded] = useState(true)
  const [notesExpanded, setNotesExpanded] = useState(true)
  const [recentExpanded, setRecentExpanded] = useState(true)
  const [docsExpanded, setDocsExpanded] = useState(true)
  const [docs, setDocs] = useState<Array<{ filename: string; relativePath: string; title: string; category: string; size: number; updatedAt: string }>>([])
  const [docCategories, setDocCategories] = useState<string[]>([])
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['']))
  const [addingCategory, setAddingCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [organizePickerFor, setOrganizePickerFor] = useState<{ filename: string; title: string } | null>(null)
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>([])
  const [renameModal, setRenameModal] = useState<{ isOpen: boolean; filename: string }>({
    isOpen: false,
    filename: ''
  })
  const [organizingNote, setOrganizingNote] = useState<string | null>(null)

  const loadDocs = useCallback(() => {
    if (window.electronAPI?.listDocs) {
      window.electronAPI.listDocs().then(setDocs).catch(() => {})
    }
    if (window.electronAPI?.listDocCategories) {
      window.electronAPI.listDocCategories().then(setDocCategories).catch(() => {})
    }
  }, [])

  useEffect(() => {
    setRecentFiles(getRecentFiles())
    loadDocs()
  }, [location.pathname, loadDocs])

  // 监听文档更新事件（归档等操作后自动刷新）
  useEffect(() => {
    const handler = () => loadDocs()
    window.addEventListener('docs-updated', handler)
    // 同时监听 IPC 的 docs-updated 事件（RSS 智能体等后台操作）
    const cleanup = window.electronAPI?.onDocsUpdated?.(() => loadDocs())
    return () => {
      window.removeEventListener('docs-updated', handler)
      cleanup?.()
    }
  }, [loadDocs])

  const [showBoardPicker, setShowBoardPicker] = useState(false)

  const handleCreateBoard = useCallback(async (name: string, presetId?: string) => {
    if (!window.electronAPI) return
    try {
      const boardId = await window.electronAPI.createBoard(name, presetId)
      await useAppStore.getState().fetchBoards()
      navigate(`/board/${boardId}`)
    } catch (error) {
      console.error('Failed to create board:', error)
      window.alert('创建看板失败，请查看控制台错误信息')
    }
  }, [navigate])

  const handleCreateNote = useCallback(async () => {
    // Check Electron environment
    if (!window.electronAPI) {
      console.warn('[Browser] Cannot create file in browser mode')
      window.alert('创建文件需要在 Electron 环境中使用\n请运行: npm run dev')
      return
    }

    try {
      const filename = await window.electronAPI.createDraftNote()
      await useAppStore.getState().fetchNotes()
      navigate(`/editor/${encodeURIComponent(filename)}`)
    } catch (error) {
      console.error('Failed to create file:', error)
      window.alert('创建文件失败，请查看控制台错误信息')
    }
  }, [navigate])

  const handleDeleteBoard = useCallback(async (boardId: string, event: React.MouseEvent) => {
    event.stopPropagation()

    if (!window.electronAPI) {
      window.alert('删除看板功能需要在 Electron 环境中使用')
      return
    }

    if (!window.confirm('确认删除该看板？')) return
    try {
      await window.electronAPI.deleteBoard(boardId)
      await useAppStore.getState().fetchBoards()
      if (location.pathname.includes(boardId)) {
        navigate('/')
      }
    } catch (error) {
      console.error('Failed to delete board:', error)
      window.alert('删除看板失败，请查看控制台错误信息')
    }
  }, [navigate, location])

  const handleDeleteNote = useCallback(async (filename: string, event: React.MouseEvent) => {
    event.stopPropagation()

    if (!window.electronAPI) {
      window.alert('删除文件需要在 Electron 环境中使用')
      return
    }

    if (!window.confirm(`确认删除 ${filename}？`)) return
    try {
      await window.electronAPI.deleteNote(filename)
      await useAppStore.getState().fetchNotes()
      toast.success('文件已删除')
      if (location.pathname.includes(encodeURIComponent(filename))) {
        navigate('/')
      }
    } catch (error) {
      console.error('Failed to delete file:', error)
      toast.error('删除文件失败')
    }
  }, [navigate, location])

  const handleRenameNote = useCallback((filename: string, event: React.MouseEvent) => {
    event.stopPropagation()
    setRenameModal({ isOpen: true, filename })
  }, [])

  const handleOpenExternalFile = useCallback(async () => {
    if (!window.electronAPI) {
      toast.error('需要在 Electron 环境中使用')
      return
    }
    try {
      const filePath = await window.electronAPI.openFileDialog()
      if (filePath) {
        await window.electronAPI.openExternalFile(filePath)
        setRecentFiles(getRecentFiles())
      }
    } catch {
      toast.error('打开文件失败')
    }
  }, [])

  const handleOrganizeNote = useCallback(async (filename: string, title: string, event: React.MouseEvent) => {
    event.stopPropagation()
    if (!window.electronAPI || organizingNote) return
    // Show category picker
    setOrganizePickerFor({ filename, title })
  }, [organizingNote])

  const doOrganize = useCallback(async (filename: string, title: string, category?: string) => {
    if (!window.electronAPI || organizingNote) return
    setOrganizingNote(filename)
    setOrganizePickerFor(null)
    try {
      const content = await window.electronAPI.readNote(filename)
      const docPath = await window.electronAPI.organizeContent(title, content, category)
      toast.success(`已整理到: ${docPath}`)
      loadDocs()
    } catch {
      toast.error('整理失败')
    } finally {
      setOrganizingNote(null)
    }
  }, [organizingNote, loadDocs])

  const handleCreateCategory = useCallback(async () => {
    const name = newCategoryName.trim()
    if (!name || !window.electronAPI) return
    try {
      await window.electronAPI.createDocCategory(name)
      setNewCategoryName('')
      setAddingCategory(false)
      loadDocs()
      toast.success(`已创建分类: ${name}`)
    } catch {
      toast.error('创建分类失败')
    }
  }, [newCategoryName, loadDocs])

  const handleConfirmRename = useCallback(async (newName: string) => {
    if (!window.electronAPI) {
      toast.error('重命名功能需要在 Electron 环境中使用')
      return
    }

    const wasCurrentFile = location.pathname.includes(encodeURIComponent(renameModal.filename))

    try {
      // Step 1: Rename the file
      await window.electronAPI.renameNote(renameModal.filename, newName)

      // Step 2: Wait for file system to settle (increased delay)
      await new Promise(resolve => setTimeout(resolve, 300))

      // Step 3: Refresh file list
      await useAppStore.getState().fetchNotes()

      // Step 4: Close modal and show success
      setRenameModal({ isOpen: false, filename: '' })
      toast.success('文件已重命名')

      // Step 5: If currently viewing this file, navigate to new path
      if (wasCurrentFile) {
        // Additional delay before navigation
        await new Promise(resolve => setTimeout(resolve, 100))
        navigate(`/editor/${encodeURIComponent(newName)}`, { replace: true })
      }
    } catch (error) {
      console.error('Failed to rename file:', error)
      toast.error('重命名失败')
      setRenameModal({ isOpen: false, filename: '' })
    }
  }, [renameModal.filename, navigate, location])

  return (
    <aside className="flex w-60 flex-shrink-0 flex-col border-r border-slate-200/80 bg-white/70 backdrop-blur overflow-y-auto dark:border-slate-800 dark:bg-slate-900/70 dark:backdrop-blur">
      {/* Dashboard link */}
      <div className="px-2 pt-2">
        <button
          onClick={() => navigate('/')}
          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
            location.pathname === '/'
              ? 'bg-slate-100 font-medium text-slate-900 dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
          }`}
        >
          <LayoutDashboard size={15} />
          <span>看板总览</span>
        </button>
      </div>

      {/* Boards section */}
      <div className="mt-3 px-2">
        <div className="flex items-center justify-between px-1">
          <button
            onClick={() => setBoardsExpanded(!boardsExpanded)}
            className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-400"
          >
            {boardsExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            看板
          </button>
          <button
            onClick={() => setShowBoardPicker(true)}
            className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800/60 dark:hover:text-slate-300"
            title="新建看板"
          >
            <Plus size={12} />
          </button>
        </div>
        {boardsExpanded && (
          <div className="mt-1 space-y-0.5">
            {boards.length === 0 && (
              <div className="px-2 py-2 text-xs text-slate-400">暂无看板</div>
            )}
            {boards.map((board) => (
              <div
                key={board.id}
                className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm cursor-pointer transition-colors ${
                  location.pathname === `/board/${board.id}`
                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
                onClick={() => navigate(`/board/${board.id}`)}
              >
                <div className="flex items-center gap-2 truncate">
                  <FolderOpen size={14} className="flex-shrink-0 text-amber-500 dark:text-amber-400" />
                  <span className="truncate">{board.name}</span>
                </div>
                <button
                  onClick={(e) => void handleDeleteBoard(board.id, e)}
                  className="hidden h-5 w-5 flex-shrink-0 items-center justify-center rounded text-slate-400 hover:text-rose-500 group-hover:flex dark:hover:text-rose-400"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Files section */}
      <div className="mt-3 flex-1 overflow-hidden px-2">
        <div className="flex items-center justify-between px-1">
          <button
            onClick={() => setNotesExpanded(!notesExpanded)}
            className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-400"
          >
            {notesExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            笔记
          </button>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => void handleOpenExternalFile()}
              className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800/60 dark:hover:text-slate-300"
              title="打开外部文件"
            >
              <FolderInput size={12} />
            </button>
            <button
              onClick={() => void handleCreateNote()}
              className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800/60 dark:hover:text-slate-300"
              title="新建笔记"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>
        {notesExpanded && (
          <div className="mt-1 max-h-full space-y-0.5 overflow-auto pb-2">
            {notes.length === 0 && (
              <div className="px-2 py-2 text-xs text-slate-400">暂无笔记</div>
            )}
            {notes.map((note) => (
              <div
                key={note.filename}
                className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 cursor-pointer transition-colors ${
                  location.pathname === `/editor/${encodeURIComponent(note.filename)}`
                    ? 'bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
                onClick={() => navigate(`/editor/${encodeURIComponent(note.filename)}`)}
              >
                <div className="flex items-center gap-2 truncate">
                  <FileText size={14} className="flex-shrink-0 text-slate-400" />
                  <div className="truncate">
                    <div className="truncate text-sm">{note.title}</div>
                    <div className="text-[10px] text-slate-400">{formatDateTime(note.updatedAt)} · {formatBytes(note.size)}</div>
                  </div>
                </div>
                <div className="hidden flex-shrink-0 items-center gap-1 group-hover:flex">
                  <button
                    onClick={(e) => void handleOrganizeNote(note.filename, note.title, e)}
                    disabled={organizingNote === note.filename}
                    className="h-5 w-5 flex items-center justify-center rounded text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 dark:hover:bg-slate-800/60 dark:hover:text-emerald-400"
                    title="整理为文档"
                  >
                    <Sparkles size={12} className={organizingNote === note.filename ? 'animate-spin' : ''} />
                  </button>
                  <button
                    onClick={(e) => handleRenameNote(note.filename, e)}
                    className="h-5 w-5 flex items-center justify-center rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800/60 dark:hover:text-blue-400"
                    title="重命名"
                  >
                    <Edit2 size={12} />
                  </button>
                  <button
                    onClick={(e) => void handleDeleteNote(note.filename, e)}
                    className="h-5 w-5 flex items-center justify-center rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-slate-800/60 dark:hover:text-rose-400"
                    title="删除"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Docs library section - always visible */}
      <div className="mt-3 px-2">
        <div className="flex items-center justify-between px-1">
          <button
            onClick={() => setDocsExpanded(!docsExpanded)}
            className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-emerald-500 dark:text-emerald-400"
          >
            {docsExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <BookOpen size={11} className="mr-0.5" />
            文档库
          </button>
          <div className="flex items-center gap-0.5">
            {docs.length > 0 && (
              <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
                {docs.length}
              </span>
            )}
            <button
              onClick={() => setAddingCategory(true)}
              className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-slate-800/60 dark:hover:text-emerald-400"
              title="新建分类"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>
        {docsExpanded && (
          <div className="mt-1 max-h-[40vh] space-y-0.5 overflow-y-auto">
            {/* Add category input */}
            {addingCategory && (
              <div className="flex items-center gap-1 px-2 py-1">
                <input
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleCreateCategory()
                    if (e.key === 'Escape') { setAddingCategory(false); setNewCategoryName('') }
                  }}
                  autoFocus
                  placeholder="分类名称"
                  className="flex-1 min-w-0 rounded border border-emerald-200 px-2 py-0.5 text-xs outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-400"
                />
                <button onClick={() => void handleCreateCategory()} className="text-emerald-500 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300"><Plus size={14} /></button>
                <button onClick={() => { setAddingCategory(false); setNewCategoryName('') }} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><X size={14} /></button>
              </div>
            )}

            {docs.length === 0 && docCategories.length === 0 ? (
              <div className="px-2 py-2 text-xs text-slate-400">
                暂无归档文档
                <span className="block mt-0.5 text-[10px] text-slate-300 dark:text-slate-600">在笔记上点击 ✨ 整理到文档库</span>
              </div>
            ) : (
              <DocTree
                docs={docs}
                categories={docCategories}
                expandedCategories={expandedCategories}
                setExpandedCategories={setExpandedCategories}
                onDelete={loadDocs}
              />
            )}
          </div>
        )}
      </div>

      {/* Organize category picker modal */}
      {organizePickerFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 dark:bg-black/60" onClick={() => setOrganizePickerFor(null)}>
          <div className="w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-100">整理到哪个分类？</div>
            <div className="space-y-1">
              <button
                onClick={() => void doOrganize(organizePickerFor.filename, organizePickerFor.title)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors dark:text-slate-300 dark:hover:bg-slate-700/50"
              >
                <BookOpen size={14} className="text-slate-400" />
                根目录（不分类）
              </button>
              {docCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => void doOrganize(organizePickerFor.filename, organizePickerFor.title, cat)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-emerald-50 transition-colors dark:text-slate-300 dark:hover:bg-slate-700/50"
                >
                  <Folder size={14} className="text-emerald-400" />
                  {cat}
                </button>
              ))}
            </div>
            <button
              onClick={() => setOrganizePickerFor(null)}
              className="mt-3 w-full rounded-lg border border-slate-200 py-1.5 text-xs text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-700/50"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Recent files section */}
      {recentFiles.length > 0 && (
        <div className="mt-2 px-2">
          <div className="flex items-center justify-between px-1">
            <button
              onClick={() => setRecentExpanded(!recentExpanded)}
              className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              {recentExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              最近
            </button>
          </div>
          {recentExpanded && (
            <div className="mt-1 space-y-0.5 pb-1">
              {recentFiles.slice(0, 8).map((file) => (
                <div
                  key={file.path}
                  className="group flex items-center gap-2 rounded-lg px-2.5 py-1.5 cursor-pointer text-slate-600 hover:bg-slate-50 transition-colors dark:text-slate-300 dark:hover:bg-slate-800/60"
                  onClick={() => {
                    if (file.isExternal) {
                      void window.electronAPI?.openExternalFile(file.path)
                    } else {
                      navigate(`/editor/${encodeURIComponent(file.path)}`)
                    }
                  }}
                  title={file.path}
                >
                  <Clock size={12} className="flex-shrink-0 text-slate-300 dark:text-slate-600" />
                  <span className="truncate text-xs">{file.name}</span>
                  {file.isExternal && (
                    <FolderInput size={10} className="flex-shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 px-3 py-2 dark:border-slate-700">
        <div
          className="min-w-0 flex-1 truncate text-[10px] text-slate-400 dark:text-slate-500"
          title={notesDirectory}
        >
          {notesDirectory}
        </div>
        <div className="flex flex-shrink-0 items-center gap-0.5">
          <button
            onClick={() => useAppStore.getState().toggleTheme()}
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300"
            title={isDark ? '切换为浅色主题' : '切换为深色主题'}
          >
            {isDark ? <Sun size={13} /> : <Moon size={13} />}
          </button>
          <button
            onClick={() => useAppStore.getState().setSettingsOpen(true)}
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300"
            title="设置"
          >
            <Settings size={13} />
          </button>
        </div>
      </div>

      {/* Rename Modal */}
      <RenameModal
        isOpen={renameModal.isOpen}
        currentName={renameModal.filename}
        onClose={() => setRenameModal({ isOpen: false, filename: '' })}
        onConfirm={handleConfirmRename}
      />

      {/* Board Preset Picker */}
      <BoardPresetPicker
        open={showBoardPicker}
        onClose={() => setShowBoardPicker(false)}
        onConfirm={(name, presetId) => void handleCreateBoard(name, presetId)}
      />
    </aside>
  )
}
