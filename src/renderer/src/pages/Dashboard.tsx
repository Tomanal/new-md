import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../stores/app-store'
import type { TaskItem, CalendarEvent, ReminderItem, WidgetType } from '../types/board'
import { readStorage, writeStorage, STORAGE_KEYS } from '../utils/storage'
import { formatDateTime, formatBytes } from '../utils/format'
import TasksWidget from '../components/widgets/TasksWidget'
import CalendarWidget from '../components/widgets/CalendarWidgetNew'
import RemindersWidget from '../components/widgets/RemindersWidget'
import MemoWidget from '../components/widgets/MemoWidget'
import { Plus, FolderOpen, FileText, ArrowRight, Clock, HardDrive } from 'lucide-react'

const WIDGET_DEFS: Array<{ type: WidgetType; title: string }> = [
  { type: 'tasks', title: '任务视图' },
  { type: 'calendar', title: '日历' },
  { type: 'reminders', title: '提醒' },
  { type: 'memo', title: '备忘录' },
]

export default function Dashboard() {
  const navigate = useNavigate()
  const { boards, notes } = useAppStore()

  const [enabledWidgets, setEnabledWidgets] = useState<WidgetType[]>(() =>
    readStorage(STORAGE_KEYS.enabledWidgets, ['tasks', 'calendar', 'reminders', 'memo'] as WidgetType[])
  )
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    readStorage(STORAGE_KEYS.tasks, [])
  )
  const [events, setEvents] = useState<CalendarEvent[]>(() => readStorage(STORAGE_KEYS.events, []))
  const [reminders, setReminders] = useState<ReminderItem[]>(() => readStorage(STORAGE_KEYS.reminders, []))
  const [memo, setMemo] = useState<string>(() => readStorage(STORAGE_KEYS.memo, ''))

  useEffect(() => writeStorage(STORAGE_KEYS.enabledWidgets, enabledWidgets), [enabledWidgets])
  useEffect(() => writeStorage(STORAGE_KEYS.tasks, tasks), [tasks])
  useEffect(() => writeStorage(STORAGE_KEYS.events, events), [events])
  useEffect(() => writeStorage(STORAGE_KEYS.reminders, reminders), [reminders])
  useEffect(() => writeStorage(STORAGE_KEYS.memo, memo), [memo])

  const removeWidget = useCallback((type: WidgetType) => {
    setEnabledWidgets((prev) => prev.filter((w) => w !== type))
  }, [])

  const addWidget = useCallback((type: WidgetType) => {
    setEnabledWidgets((prev) => (prev.includes(type) ? prev : [...prev, type]))
  }, [])

  const availableWidgets = WIDGET_DEFS.filter((w) => !enabledWidgets.includes(w.type))

  const handleCreateBoard = async () => {
    if (!window.electronAPI) {
      window.alert('创建看板功能需要在 Electron 环境中使用\n请运行: npm run dev')
      return
    }

    const name = window.prompt('看板名称')
    if (!name?.trim()) return
    try {
      const boardId = await window.electronAPI.createBoard(name.trim())
      await useAppStore.getState().fetchBoards()
      navigate(`/board/${boardId}`)
    } catch (error) {
      console.error('Failed to create board:', error)
      window.alert('创建看板失败')
    }
  }

  const handleCreateNote = async () => {
    if (!window.electronAPI) {
      console.warn('[Browser] Cannot create file in browser mode')
      window.alert('创建文件需要在 Electron 环境中使用')
      return
    }

    try {
      const filename = await window.electronAPI.createDraftNote()
      await useAppStore.getState().fetchNotes()
      navigate(`/editor/${encodeURIComponent(filename)}`)
    } catch (error) {
      console.error('Failed to create file:', error)
      window.alert('创建文件失败')
    }
  }

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-50 to-slate-100/50 px-6 py-6 dark:from-slate-950 dark:to-slate-900/50">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">工作台</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">管理你的看板、文档和日常事项</p>
      </div>

      {/* Quick actions: boards & documents */}
      <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Boards Card */}
        <div className="group rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:shadow-lg dark:shadow-black/30 dark:hover:border-slate-700">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-500/20">
                <FolderOpen size={18} className="text-amber-600 dark:text-amber-300" />
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">看板</h3>
            </div>
            <button
              onClick={() => void handleCreateBoard()}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-amber-600 hover:shadow active:scale-95 dark:text-slate-950"
            >
              <Plus size={14} /> 新建
            </button>
          </div>

          {boards.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="mb-2 rounded-full bg-slate-100 p-3 dark:bg-slate-800">
                <FolderOpen size={24} className="text-slate-400 dark:text-slate-600" />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">还没有看板</p>
              <p className="mt-1 text-xs text-slate-400">创建一个开始组织你的工作</p>
            </div>
          ) : (
            <div className="space-y-2">
              {boards.slice(0, 5).map((board) => (
                <button
                  key={board.id}
                  onClick={() => navigate(`/board/${board.id}`)}
                  className="group/item flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all hover:bg-amber-50/50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-md bg-amber-100 p-1.5 dark:bg-amber-500/20">
                      <FolderOpen size={14} className="text-amber-600 dark:text-amber-300" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{board.name}</p>
                      {board.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{board.description}</p>
                      )}
                    </div>
                  </div>
                  <ArrowRight size={16} className="text-slate-400 transition-transform group-hover/item:translate-x-1" />
                </button>
              ))}
              {boards.length > 5 && (
                <button className="w-full py-2 text-center text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300">
                  查看全部 {boards.length} 个看板 →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Documents Card */}
        <div className="group rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:shadow-lg dark:shadow-black/30 dark:hover:border-slate-700">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-500/20">
                <FileText size={18} className="text-blue-600 dark:text-blue-300" />
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">最近文档</h3>
            </div>
            <button
              onClick={() => void handleCreateNote()}
              className="flex items-center gap-1.5 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-blue-600 hover:shadow active:scale-95 dark:text-slate-950"
            >
              <Plus size={14} /> 新建
            </button>
          </div>

          {notes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="mb-2 rounded-full bg-slate-100 p-3 dark:bg-slate-800">
                <FileText size={24} className="text-slate-400 dark:text-slate-600" />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">还没有文档</p>
              <p className="mt-1 text-xs text-slate-400">创建一个 Markdown 文档开始写作</p>
            </div>
          ) : (
            <div className="space-y-2">
              {notes.slice(0, 5).map((note) => (
                <button
                  key={note.filename}
                  onClick={() => navigate(`/editor/${encodeURIComponent(note.filename)}`)}
                  className="group/item flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all hover:bg-blue-50/50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex flex-1 items-center gap-3 overflow-hidden">
                    <div className="rounded-md bg-blue-100 p-1.5 dark:bg-blue-500/20">
                      <FileText size={14} className="text-blue-600 dark:text-blue-300" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">{note.title}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1">
                          <Clock size={10} />
                          <span>{formatDateTime(note.updatedAt)}</span>
                        </div>
                        <span>·</span>
                        <div className="flex items-center gap-1">
                          <HardDrive size={10} />
                          <span>{formatBytes(note.size)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={16} className="flex-shrink-0 text-slate-400 transition-transform group-hover/item:translate-x-1" />
                </button>
              ))}
              {notes.length > 5 && (
                <button className="w-full py-2 text-center text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300">
                  查看全部 {notes.length} 个文档 →
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Widget controls */}
      {availableWidgets.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">添加组件：</span>
          {availableWidgets.map((w) => (
            <button
              key={w.type}
              onClick={() => addWidget(w.type)}
              className="flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white/50 px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
            >
              <Plus size={12} /> {w.title}
            </button>
          ))}
        </div>
      )}

      {/* Widgets grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {enabledWidgets.includes('tasks') && (
          <TasksWidget tasks={tasks} onTasksChange={setTasks} onRemove={() => removeWidget('tasks')} />
        )}
        {enabledWidgets.includes('calendar') && (
          <CalendarWidget events={events} onEventsChange={setEvents} onRemove={() => removeWidget('calendar')} />
        )}
        {enabledWidgets.includes('reminders') && (
          <RemindersWidget reminders={reminders} onRemindersChange={setReminders} onRemove={() => removeWidget('reminders')} />
        )}
        {enabledWidgets.includes('memo') && (
          <MemoWidget memo={memo} onMemoChange={setMemo} onRemove={() => removeWidget('memo')} />
        )}
      </div>
    </div>
  )
}
