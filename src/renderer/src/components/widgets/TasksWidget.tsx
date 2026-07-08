import { useState } from 'react'
import type { TaskItem, TaskStatus, AgentTaskPayload } from '../../types/board'
import { formatDateTime } from '../../utils/format'
import WidgetCard from './WidgetCard'
import { Plus, Zap, Trash2, Clock, CircleDot, ClipboardPaste, Check, X, FileText } from 'lucide-react'

const STATUS_CONFIG: Record<TaskStatus, {
  label: string
  dot: string
  bg: string
  activeBg: string
  text: string
}> = {
  todo: {
    label: '待办',
    dot: 'bg-slate-400 dark:bg-slate-500',
    bg: 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
    activeBg: 'border-slate-400 bg-slate-50 text-slate-700 shadow-sm shadow-slate-200/50 dark:border-slate-500 dark:bg-slate-500/15 dark:text-slate-400 dark:shadow-none',
    text: 'text-slate-500 dark:text-slate-400',
  },
  doing: {
    label: '进行中',
    dot: 'bg-amber-400 dark:bg-amber-500',
    bg: 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
    activeBg: 'border-amber-400 bg-amber-50 text-amber-700 shadow-sm shadow-amber-200/50 dark:border-amber-500 dark:bg-amber-500/15 dark:text-amber-400 dark:shadow-none',
    text: 'text-amber-600 dark:text-amber-400',
  },
  blocked: {
    label: '阻塞',
    dot: 'bg-rose-400 dark:bg-rose-500',
    bg: 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
    activeBg: 'border-rose-400 bg-rose-50 text-rose-700 shadow-sm shadow-rose-200/50 dark:border-rose-500 dark:bg-rose-500/15 dark:text-rose-400 dark:shadow-none',
    text: 'text-rose-500 dark:text-rose-400',
  },
  done: {
    label: '完成',
    dot: 'bg-emerald-400 dark:bg-emerald-500',
    bg: 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
    activeBg: 'border-emerald-400 bg-emerald-50 text-emerald-700 shadow-sm shadow-emerald-200/50 dark:border-emerald-500 dark:bg-emerald-500/15 dark:text-emerald-400 dark:shadow-none',
    text: 'text-emerald-500 dark:text-emerald-400',
  },
}

const STATUS_CYCLE: TaskStatus[] = ['todo', 'doing', 'done']

interface TasksWidgetProps {
  tasks: TaskItem[]
  onTasksChange: (tasks: TaskItem[]) => void
  onRemove?: () => void
  locked?: boolean
  widgetKey?: string
}

export default function TasksWidget({ tasks, onTasksChange, onRemove, locked, widgetKey }: TasksWidgetProps) {
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDetail, setTaskDetail] = useState('')
  const [showInput, setShowInput] = useState(false)
  const [showSync, setShowSync] = useState(false)
  const [syncJson, setSyncJson] = useState('')
  const [syncMsg, setSyncMsg] = useState('')
  const [organizing, setOrganizing] = useState(false)

  const addTask = () => {
    if (!taskTitle.trim()) return
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: taskTitle.trim(),
      detail: taskDetail.trim() || undefined,
      status: 'todo',
      source: 'manual',
      updatedAt: new Date().toISOString(),
    }
    onTasksChange([newTask, ...tasks])
    setTaskTitle('')
    setTaskDetail('')
    setShowInput(false)
  }

  const cycleStatus = (id: string) => {
    onTasksChange(
      tasks.map((t) => {
        if (t.id !== id) return t
        const curIdx = STATUS_CYCLE.indexOf(t.status)
        const nextStatus = STATUS_CYCLE[(curIdx + 1) % STATUS_CYCLE.length]
        return { ...t, status: nextStatus, updatedAt: new Date().toISOString() }
      })
    )
  }

  const setStatus = (id: string, status: TaskStatus) => {
    onTasksChange(
      tasks.map((t) => (t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t))
    )
  }

  const removeTask = (id: string) => {
    onTasksChange(tasks.filter((t) => t.id !== id))
  }

  const applyAgentSync = () => {
    if (!syncJson.trim()) return
    try {
      const payload = JSON.parse(syncJson) as AgentTaskPayload
      if (!payload.source || !Array.isArray(payload.tasks)) throw new Error('Invalid')

      const next = [...tasks]
      payload.tasks.forEach((incoming, index) => {
        const id = incoming.id || `agent-${payload.source}-${Date.now()}-${index}`
        const idx = next.findIndex((t) => t.id === id)
        const row: TaskItem = {
          id,
          title: incoming.title,
          detail: incoming.detail,
          status: incoming.status,
          source: 'agent',
          updatedAt: payload.updatedAt || new Date().toISOString(),
        }
        if (idx >= 0) next[idx] = { ...next[idx], ...row }
        else next.unshift(row)
      })
      onTasksChange(next)
      setSyncMsg(`${payload.source} · ${payload.tasks.length} 条任务已同步`)
      setSyncJson('')
      setShowSync(false)
      setTimeout(() => setSyncMsg(''), 4000)
    } catch {
      setSyncMsg('JSON 格式错误，请检查')
      setTimeout(() => setSyncMsg(''), 3000)
    }
  }

  const organizeToDoc = async () => {
    if (tasks.length === 0 || organizing) return
    setOrganizing(true)
    try {
      const content = tasks.map((t) => {
        const statusLabel = STATUS_CONFIG[t.status]?.label || t.status
        return `- ${t.title}（${statusLabel}）${t.detail ? '：' + t.detail : ''}`
      }).join('\n')
      const filename = await window.electronAPI.organizeContent('任务整理', content)
      setSyncMsg(`已整理为文档: ${filename}`)
      setTimeout(() => setSyncMsg(''), 4000)
    } catch (err) {
      setSyncMsg('整理失败')
      setTimeout(() => setSyncMsg(''), 3000)
    } finally {
      setOrganizing(false)
    }
  }

  // 统计
  const statusCounts = tasks.reduce<Record<TaskStatus, number>>(
    (acc, t) => { acc[t.status]++; return acc },
    { todo: 0, doing: 0, blocked: 0, done: 0 }
  )
  const doneCount = statusCounts.done
  const totalCount = tasks.length
  const progress = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0

  return (
    <WidgetCard title="任务视图" subtitle={`${totalCount} 个任务`} onRemove={onRemove} locked={locked} widgetKey={widgetKey}>
      {/* 进度条 */}
      {totalCount > 0 && (
        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between">
            <div className="flex gap-3">
              {(Object.keys(STATUS_CONFIG) as TaskStatus[]).map((status) => (
                statusCounts[status] > 0 && (
                  <div key={status} className="flex items-center gap-1">
                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_CONFIG[status].dot}`} />
                    <span className={`text-[10px] font-medium ${STATUS_CONFIG[status].text}`}>
                      {statusCounts[status]}
                    </span>
                  </div>
                )
              ))}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-slate-400">{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* 操作栏 */}
      <div className="mb-3 flex items-center gap-2">
        <button
          onClick={() => { setShowInput(!showInput); setShowSync(false) }}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:shadow-md active:scale-95 dark:text-slate-950"
        >
          <Plus size={13} /> 新任务
        </button>
        <button
          onClick={() => { setShowSync(!showSync); setShowInput(false) }}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-all ${
            showSync
              ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-400'
              : 'border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400'
          }`}
        >
          <Zap size={12} /> Agent 同步
        </button>
        {tasks.length > 0 && (
          <button
            onClick={() => void organizeToDoc()}
            disabled={organizing}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500 transition-all hover:border-emerald-300 hover:text-emerald-600 hover:shadow-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
          >
            <FileText size={12} /> {organizing ? '整理中...' : '整理'}
          </button>
        )}
        {syncMsg && (
          <span className="ml-auto text-[10px] font-medium text-emerald-500 dark:text-emerald-400">{syncMsg}</span>
        )}
      </div>

      {/* 折叠输入区 */}
      {showInput && (
        <div className="mb-3 space-y-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-800/60 dark:bg-amber-500/10">
          <input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTask()}
            placeholder="任务标题..."
            autoFocus
            className="w-full rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-sm outline-none transition-all focus:border-amber-400 focus:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
          />
          <input
            value={taskDetail}
            onChange={(e) => setTaskDetail(e.target.value)}
            placeholder="任务说明（可选）"
            className="w-full rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-sm outline-none transition-all focus:border-amber-400 focus:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowInput(false)} className="rounded-lg px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60">
              取消
            </button>
            <button onClick={addTask} className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-600 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400">
              创建
            </button>
          </div>
        </div>
      )}

      {/* Agent 同步粘贴区 */}
      {showSync && (
        <div className="mb-3 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-800/60 dark:bg-indigo-500/10">
          <div className="flex items-center gap-1.5 text-[11px] text-indigo-500 dark:text-indigo-400">
            <ClipboardPaste size={11} />
            <span>粘贴 Agent JSON 数据</span>
          </div>
          <textarea
            value={syncJson}
            onChange={(e) => setSyncJson(e.target.value)}
            placeholder={`{\n  "source": "claude-agent",\n  "tasks": [\n    { "id": "t1", "title": "任务名", "status": "doing", "detail": "说明" }\n  ]\n}`}
            rows={5}
            autoFocus
            className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 font-mono text-xs leading-relaxed text-slate-700 outline-none transition-all focus:border-indigo-400 focus:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-2 dark:focus:ring-indigo-400/20"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => { setShowSync(false); setSyncJson('') }} className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60">
              <X size={11} /> 取消
            </button>
            <button onClick={applyAgentSync} className="flex items-center gap-1 rounded-lg bg-indigo-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400">
              <Check size={11} /> 同步
            </button>
          </div>
        </div>
      )}

      {/* 任务列表 */}
      <div className="max-h-72 space-y-2 overflow-auto pr-0.5">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8">
            <div className="relative">
              <div className="absolute -inset-2 rounded-full bg-amber-100/60 blur-md dark:bg-amber-500/10" />
              <CircleDot size={36} className="relative text-slate-300 dark:text-slate-600" strokeWidth={1.5} />
            </div>
            <p className="mt-3 text-sm text-slate-400 dark:text-slate-400">暂无任务</p>
            <p className="mt-0.5 text-xs text-slate-300 dark:text-slate-500">点击「新任务」或「Agent 同步」开始</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className={`group relative rounded-xl border p-3 transition-all hover:shadow-sm ${
                task.status === 'done'
                  ? 'border-slate-100 bg-slate-50/50 opacity-70 dark:border-slate-700 dark:bg-slate-800/60'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
              }`}
            >
              {/* 左侧状态条 */}
              <div className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-full ${STATUS_CONFIG[task.status].dot}`} />

              <div className="pl-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-medium leading-snug ${
                      task.status === 'done' ? 'text-slate-500 line-through decoration-slate-300 dark:text-slate-400 dark:decoration-slate-600' : 'text-slate-800 dark:text-slate-100'
                    }`}>
                      {task.title}
                    </div>
                    {task.detail && (
                      <div className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{task.detail}</div>
                    )}
                  </div>
                  <button
                    onClick={() => removeTask(task.id)}
                    className="flex-shrink-0 rounded-lg p-1 opacity-0 transition-all hover:bg-rose-50 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 size={12} className="text-slate-300 hover:text-rose-400 dark:text-slate-600 dark:hover:text-rose-400" />
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-400">
                    <Clock size={9} />
                    <span>{formatDateTime(task.updatedAt)}</span>
                    {task.source === 'agent' && (
                      <span className="ml-1 rounded bg-indigo-50 px-1 py-0.5 text-[9px] font-medium text-indigo-500 dark:bg-indigo-500/20 dark:text-indigo-300">Agent</span>
                    )}
                  </div>
                  {/* 状态切换：点击当前状态循环，或展开选择 */}
                  <div className="flex gap-1">
                    <button
                      onClick={() => cycleStatus(task.id)}
                      className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-medium transition-all ${STATUS_CONFIG[task.status].activeBg}`}
                      title="点击切换状态"
                    >
                      {STATUS_CONFIG[task.status].label}
                    </button>
                    {task.status === 'blocked' ? null : (
                      <button
                        onClick={() => setStatus(task.id, 'blocked')}
                        className={`rounded-lg border px-1.5 py-0.5 text-[10px] font-medium transition-all ${STATUS_CONFIG.blocked.bg} hover:bg-rose-50 dark:hover:bg-rose-500/10`}
                        title="标记阻塞"
                      >
                        !
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </WidgetCard>
  )
}
