import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Responsive, useContainerWidth, verticalCompactor } from 'react-grid-layout'
import type { Layout, LayoutItem } from 'react-grid-layout'
import type { BoardConfig, WidgetConfig, WidgetType, TaskItem, CalendarEvent, ReminderItem, TodoItem, TodosData, CustomViewItem, CustomViewData, WeatherConfig, RssFeedData, CountdownData } from '../types/board'
import { useWidgetData } from '../hooks/useWidgetData'
import { Plus, RefreshCw, ArrowLeft, LayoutGrid, Lock, Unlock } from 'lucide-react'
import ErrorBoundary from '../components/ErrorBoundary'

import TasksWidget from '../components/widgets/TasksWidget'
import CalendarWidget from '../components/widgets/CalendarWidgetNew'
import RemindersWidget from '../components/widgets/RemindersWidget'
import MemoWidget from '../components/widgets/MemoWidget'
import RecentFilesWidget from '../components/widgets/RecentFilesWidget'
import TodosWidget from '../components/widgets/TodosWidget'
import WeatherWidget from '../components/widgets/WeatherWidget'
import CustomViewWidget from '../components/widgets/CustomViewWidget'
import RssFeedWidget from '../components/widgets/RssFeedWidget'
import CountdownWidget from '../components/widgets/CountdownWidget'

import 'react-grid-layout/css/styles.css'

// ── Widget Data Wrapper ──

interface BridgeProps {
  boardId: string
  dataFile: string
  onRemove: () => void
  locked: boolean
}

function WidgetRenderer({ widget, boardId, onRemove, locked }: { widget: WidgetConfig; boardId: string; onRemove: () => void; locked: boolean }) {
  const props: BridgeProps = { boardId, dataFile: widget.dataFile, onRemove, locked }
  switch (widget.type) {
    case 'tasks':      return <TasksDataBridge {...props} />
    case 'calendar':   return <CalendarDataBridge {...props} />
    case 'reminders':  return <RemindersDataBridge {...props} />
    case 'memo':       return <MemoDataBridge {...props} />
    case 'recent-files': return <RecentFilesWidget onRemove={onRemove} locked={locked} />
    case 'todos':      return <TodosDataBridge {...props} />
    case 'weather':    return <WeatherDataBridge {...props} />
    case 'custom-view': return <CustomViewDataBridge {...props} />
    case 'rss-feed':    return <RssFeedDataBridge {...props} />
    case 'countdown':   return <CountdownDataBridge {...props} />
    default:           return <div className="p-4 text-sm text-slate-400">未知组件: {widget.type}</div>
  }
}

function TasksDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [tasks, setTasks] = useWidgetData<TaskItem[]>(boardId, dataFile, [])
  return <TasksWidget tasks={tasks} onTasksChange={setTasks} onRemove={onRemove} locked={locked} widgetKey={dataFile} />
}

function CalendarDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [events, setEvents] = useWidgetData<CalendarEvent[]>(boardId, dataFile, [])
  return <CalendarWidget events={events} onEventsChange={setEvents} onRemove={onRemove} locked={locked} />
}

function RemindersDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [reminders, setReminders] = useWidgetData<ReminderItem[]>(boardId, dataFile, [])
  return <RemindersWidget reminders={reminders} onRemindersChange={setReminders} onRemove={onRemove} locked={locked} />
}

function MemoDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [memoData, setMemoData] = useWidgetData<{ text: string }>(boardId, dataFile, { text: '' })
  return <MemoWidget memo={memoData?.text ?? ''} onMemoChange={(text) => setMemoData({ text })} onRemove={onRemove} locked={locked} />
}

function TodosDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [raw, setRaw] = useWidgetData<TodosData | TodoItem[]>(boardId, dataFile, { groups: [], items: [] })
  // 兼容旧数据格式（纯数组）
  const data: TodosData = Array.isArray(raw) ? { groups: [], items: raw } : (raw ?? { groups: [], items: [] })
  const handleChange = (d: TodosData) => setRaw(d)
  return <TodosWidget data={data} onDataChange={handleChange} onRemove={onRemove} locked={locked} />
}

function WeatherDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [config, setConfig] = useWidgetData<WeatherConfig>(boardId, dataFile, { city: '', unit: 'celsius' })
  return <WeatherWidget config={config} onConfigChange={setConfig} onRemove={onRemove} locked={locked} />
}

function CustomViewDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [raw, setRaw] = useWidgetData<CustomViewData | CustomViewItem[]>(boardId, dataFile, { tags: [], items: [] })
  // 兼容旧数据格式（纯数组）
  const data: CustomViewData = Array.isArray(raw)
    ? {
        tags: [...new Set(raw.map(i => i.category).filter((c): c is string => !!c))],
        items: raw,
      }
    : (raw ?? { tags: [], items: [] })
  const handleChange = (d: CustomViewData) => setRaw(d)
  return <CustomViewWidget data={data} onDataChange={handleChange} onRemove={onRemove} locked={locked} widgetKey={dataFile} />
}

function RssFeedDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [data, setData] = useWidgetData<RssFeedData>(boardId, dataFile, { sources: [], items: [], lastFetch: '', refreshInterval: 30, maxItems: 50 })
  return <RssFeedWidget data={data} onDataChange={setData} onRemove={onRemove} locked={locked} />
}

function CountdownDataBridge({ boardId, dataFile, onRemove, locked }: BridgeProps) {
  const [data, setData] = useWidgetData<CountdownData>(boardId, dataFile, { items: [] })
  return <CountdownWidget data={data} onDataChange={setData} onRemove={onRemove} locked={locked} />
}

// ── Widget Type Picker ──

const WIDGET_OPTIONS: Array<{ type: WidgetType; label: string; desc: string }> = [
  { type: 'tasks', label: '任务视图', desc: '管理任务和状态' },
  { type: 'calendar', label: '日历', desc: '按日期管理事项' },
  { type: 'todos', label: '待办事项', desc: '简单勾选列表' },
  { type: 'reminders', label: '事项提醒', desc: '到期清单' },
  { type: 'memo', label: '备忘录', desc: '随手记录' },
  { type: 'recent-files', label: '最近文件', desc: '最近编辑的笔记' },
  { type: 'weather', label: '天气', desc: '城市天气预报' },
  { type: 'custom-view', label: '自定义视图', desc: '收藏链接和资讯' },
  { type: 'rss-feed', label: '资讯订阅', desc: '订阅 RSS 资讯源' },
  { type: 'countdown', label: '事件倒数', desc: '重要日子倒计时' },
]

function AddWidgetMenu({ onAdd, onClose }: { onAdd: (type: WidgetType) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40" onClick={onClose}>
      <div
        className="absolute right-6 top-20 w-56 rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:shadow-xl dark:shadow-black/40 dark:ring-1 dark:ring-white/5"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="px-3 py-2 text-xs font-medium text-slate-400 dark:text-slate-500">添加组件</p>
        {WIDGET_OPTIONS.map((opt) => (
          <button
            key={opt.type}
            onClick={() => { onAdd(opt.type); onClose() }}
            className="flex w-full items-start gap-2 px-3 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50"
          >
            <LayoutGrid size={14} className="mt-0.5 text-slate-400 dark:text-slate-500" />
            <div>
              <div className="text-sm text-slate-700 dark:text-slate-300">{opt.label}</div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500">{opt.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Main BoardView ──

const WIDGET_DEFAULTS_MAP: Record<WidgetType, { w: number; h: number; minW: number; minH: number; title: string; dataFile: string }> = {
  'tasks':        { w: 6, h: 5, minW: 4, minH: 3, title: '任务视图', dataFile: 'tasks.json' },
  'calendar':     { w: 6, h: 6, minW: 4, minH: 4, title: '日历', dataFile: 'calendar.json' },
  'todos':        { w: 4, h: 4, minW: 3, minH: 3, title: '待办事项', dataFile: 'todos.json' },
  'reminders':    { w: 4, h: 4, minW: 3, minH: 3, title: '事项提醒', dataFile: 'reminders.json' },
  'memo':         { w: 4, h: 4, minW: 3, minH: 3, title: '备忘录', dataFile: 'memo.json' },
  'recent-files': { w: 4, h: 4, minW: 3, minH: 2, title: '最近文件', dataFile: 'recent-files.json' },
  'weather':      { w: 4, h: 4, minW: 3, minH: 3, title: '天气', dataFile: 'weather.json' },
  'custom-view':  { w: 6, h: 4, minW: 3, minH: 3, title: '自定义视图', dataFile: 'custom-view.json' },
  'rss-feed':     { w: 6, h: 5, minW: 4, minH: 3, title: '资讯订阅', dataFile: 'rss-feed.json' },
  'countdown':    { w: 4, h: 4, minW: 3, minH: 3, title: '事件倒数', dataFile: 'countdown.json' },
}

export default function BoardView() {
  const { boardId } = useParams<{ boardId: string }>()
  const navigate = useNavigate()
  const [config, setConfig] = useState<BoardConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const { width: containerWidth, containerRef: gridContainerRef } = useContainerWidth()

  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>()

  const isLocked = config?.locked ?? false

  const loadBoard = useCallback(async () => {
    if (!boardId) return
    setLoading(true)
    setError(null)
    try {
      const boardConfig = await window.electronAPI.readBoardConfig(boardId)
      setConfig(boardConfig)
    } catch (err) {
      setError('无法加载看板配置')
      console.error('Failed to load board:', err)
    } finally {
      setLoading(false)
    }
  }, [boardId])

  useEffect(() => {
    void loadBoard()
  }, [loadBoard])

  const layout = useMemo<LayoutItem[]>(() => {
    if (!config) return []
    return config.widgets.map((w) => ({
      i: w.id,
      x: w.x ?? 0,
      y: w.y ?? 0,
      w: w.w ?? 6,
      h: w.h ?? 4,
      minW: w.minW ?? 2,
      minH: w.minH ?? 2,
    }))
  }, [config])

  const saveConfig = useCallback(
    (newConfig: BoardConfig) => {
      if (!boardId) return
      setConfig(newConfig)
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        window.electronAPI.saveBoardConfig(boardId, newConfig).catch(console.error)
      }, 500)
    },
    [boardId]
  )

  const handleLayoutChange = useCallback(
    (newLayout: Layout) => {
      if (!config || isLocked) return
      const updatedWidgets = config.widgets.map((widget) => {
        const item = newLayout.find((l) => l.i === widget.id)
        if (!item) return widget
        return { ...widget, x: item.x, y: item.y, w: item.w, h: item.h }
      })
      saveConfig({ ...config, widgets: updatedWidgets })
    },
    [config, saveConfig, isLocked]
  )

  const handleRemoveWidget = useCallback(
    (widgetId: string) => {
      if (!config || isLocked) return
      saveConfig({ ...config, widgets: config.widgets.filter((w) => w.id !== widgetId) })
    },
    [config, saveConfig, isLocked]
  )

  const handleAddWidget = useCallback(
    (type: WidgetType) => {
      if (!config) return
      const defaults = WIDGET_DEFAULTS_MAP[type]
      const count = config.widgets.filter((w) => w.type === type).length
      const suffix = count > 0 ? `-${count + 1}` : '-1'
      const dataFile = count > 0 ? defaults.dataFile.replace('.json', `-${count + 1}.json`) : defaults.dataFile

      const newWidget: WidgetConfig = {
        id: `${type}${suffix}`,
        type,
        title: defaults.title,
        file: null,
        dataFile,
        position: { row: 99, col: 0 },
        x: 0,
        y: Infinity,
        w: defaults.w,
        h: defaults.h,
        minW: defaults.minW,
        minH: defaults.minH,
      }

      saveConfig({ ...config, widgets: [...config.widgets, newWidget] })
    },
    [config, saveConfig]
  )

  const toggleLock = useCallback(() => {
    if (!config) return
    const newLocked = !isLocked
    saveConfig({ ...config, locked: newLocked })
    window.electronAPI.setAlwaysOnTop(newLocked)
  }, [config, saveConfig, isLocked])

  if (loading) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">加载中...</div>
  }

  if (error || !config) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <div className="text-sm text-rose-600 dark:text-rose-400">{error || '看板不存在'}</div>
        <button onClick={() => navigate('/')} className="rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-600/60">
          返回总览
        </button>
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto px-4 py-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800/60 dark:hover:text-slate-300">
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{config.name}</h1>
              {isLocked && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">已固定</span>}
            </div>
            {config.description && <p className="text-xs text-slate-500 dark:text-slate-400">{config.description}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleLock}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
              isLocked
                ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500/30'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60'
            }`}
            title={isLocked ? '解锁编辑' : '固定看板'}
          >
            {isLocked ? <><Lock size={12} /> 已固定</> : <><Unlock size={12} /> 固定</>}
          </button>
          <button
            onClick={() => void loadBoard()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60"
          >
            <RefreshCw size={13} /> 刷新
          </button>
          {!isLocked && (
            <button
              onClick={() => setShowAddMenu(true)}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-600 dark:text-slate-950"
            >
              <Plus size={13} /> 添加组件
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {config.widgets.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
          <LayoutGrid size={32} className="text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-400">看板为空，点击"添加组件"开始</p>
        </div>
      ) : (
        <div ref={gridContainerRef as React.Ref<HTMLDivElement>}>
          {containerWidth > 0 && (
            <Responsive
              className="board-grid"
              width={containerWidth}
              layouts={{ lg: layout }}
              breakpoints={{ lg: 1024, md: 768, sm: 480 }}
              cols={{ lg: 12, md: 8, sm: 4 }}
              rowHeight={60}
              dragConfig={{ enabled: !isLocked, handle: '.widget-drag-handle' }}
              resizeConfig={{ enabled: !isLocked }}
              onLayoutChange={handleLayoutChange}
              compactor={verticalCompactor}
              margin={[12, 12] as const}
            >
              {config.widgets.map((widget) => (
                <div key={widget.id} className="h-full overflow-hidden">
                  <ErrorBoundary label={widget.title || widget.type}>
                    <WidgetRenderer
                      widget={widget}
                      boardId={boardId!}
                      onRemove={() => handleRemoveWidget(widget.id)}
                      locked={isLocked}
                    />
                  </ErrorBoundary>
                </div>
              ))}
            </Responsive>
          )}
        </div>
      )}

      {/* Add widget menu */}
      {showAddMenu && !isLocked && (
        <AddWidgetMenu onAdd={handleAddWidget} onClose={() => setShowAddMenu(false)} />
      )}
    </div>
  )
}
