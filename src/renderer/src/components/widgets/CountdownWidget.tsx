import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { differenceInCalendarDays, differenceInHours, differenceInMinutes, format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { CalendarPlus, Hourglass, Pin, Trash2, X } from 'lucide-react'
import type { CalendarEvent, CountdownColor, CountdownData, CountdownItem } from '../../types/board'
import { toDateKey } from '../../utils/format'
import WidgetCard from './WidgetCard'

interface CountdownWidgetProps {
  data: CountdownData
  onDataChange: (data: CountdownData) => void
  onRemove?: () => void
  locked?: boolean
}

const COLOR_OPTIONS: CountdownColor[] = ['amber', 'blue', 'rose', 'emerald', 'violet', 'slate']

interface ColorClasses {
  /** 实心色块：取色器圆点 / "就是今天" 徽标背景 */
  dot: string
  /** 大号数字与"还有/已过"文字 */
  text: string
  /** 未来事件的 D-day 徽标底色与文字色 */
  badgeBg: string
  badgeText: string
  /** 卡片左侧色条 */
  bar: string
}

const COLOR_CLASSES: Record<CountdownColor, ColorClasses> = {
  amber: {
    dot: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-100 dark:bg-amber-500/20',
    badgeText: 'text-amber-700 dark:text-amber-300',
    bar: 'bg-amber-400 dark:bg-amber-500',
  },
  blue: {
    dot: 'bg-blue-500',
    text: 'text-blue-600 dark:text-blue-400',
    badgeBg: 'bg-blue-100 dark:bg-blue-500/20',
    badgeText: 'text-blue-700 dark:text-blue-300',
    bar: 'bg-blue-400 dark:bg-blue-500',
  },
  rose: {
    dot: 'bg-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-100 dark:bg-rose-500/20',
    badgeText: 'text-rose-700 dark:text-rose-300',
    bar: 'bg-rose-400 dark:bg-rose-500',
  },
  emerald: {
    dot: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-500/20',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-400 dark:bg-emerald-500',
  },
  violet: {
    dot: 'bg-violet-500',
    text: 'text-violet-600 dark:text-violet-400',
    badgeBg: 'bg-violet-100 dark:bg-violet-500/20',
    badgeText: 'text-violet-700 dark:text-violet-300',
    bar: 'bg-violet-400 dark:bg-violet-500',
  },
  slate: {
    dot: 'bg-slate-500',
    text: 'text-slate-600 dark:text-slate-300',
    badgeBg: 'bg-slate-200 dark:bg-slate-600/40',
    badgeText: 'text-slate-700 dark:text-slate-300',
    bar: 'bg-slate-400 dark:bg-slate-500',
  },
}

type Phase = 'future' | 'today' | 'past'

interface Remaining {
  /** 目标日期与今天相差的日历天数，用于 D-day 徽标与排序 */
  dayDiff: number
  phase: Phase
  bigValue: number
  bigUnit: string
}

/**
 * 计算倒数项的剩余/已过时间。
 * 全天事件只比较日历日期；非全天事件在"目标日就是今天"时会精确到时/分。
 */
function computeRemaining(item: CountdownItem, now: Date): Remaining {
  const target = new Date(item.targetDate)
  const dayDiff = differenceInCalendarDays(target, now)

  if (dayDiff > 0) {
    return { dayDiff, phase: 'future', bigValue: dayDiff, bigUnit: '天' }
  }

  if (dayDiff === 0) {
    if (!item.allDay && target.getTime() > now.getTime()) {
      const hours = differenceInHours(target, now)
      if (hours >= 1) return { dayDiff, phase: 'future', bigValue: hours, bigUnit: '小时' }
      const minutes = Math.max(1, differenceInMinutes(target, now))
      return { dayDiff, phase: 'future', bigValue: minutes, bigUnit: '分钟' }
    }
    return { dayDiff, phase: 'today', bigValue: 0, bigUnit: '' }
  }

  return { dayDiff, phase: 'past', bigValue: -dayDiff, bigUnit: '天' }
}

/** D-day 徽标：D-7（还有 7 天）/ D-day（当天）/ D+3（已过 3 天） */
function formatDDay(dayDiff: number): string {
  if (dayDiff > 0) return `D-${dayDiff}`
  if (dayDiff === 0) return 'D-day'
  return `D+${-dayDiff}`
}

function formatTargetDate(item: CountdownItem, now: Date): string {
  const d = new Date(item.targetDate)
  const sameYear = d.getFullYear() === now.getFullYear()
  const pattern = `${sameYear ? '' : 'yyyy年'}M月d日 EEEE${item.allDay ? '' : ' HH:mm'}`
  return format(d, pattern, { locale: zhCN })
}

/** 排序：置顶优先 → 最近的未来事件（含今天）→ 过期事件（最近过期的排前面） */
function compareItems(a: CountdownItem, b: CountdownItem, now: Date): number {
  const aPinned = a.pinned ? 1 : 0
  const bPinned = b.pinned ? 1 : 0
  if (aPinned !== bPinned) return bPinned - aPinned

  const ad = differenceInCalendarDays(new Date(a.targetDate), now)
  const bd = differenceInCalendarDays(new Date(b.targetDate), now)
  const aFuture = ad >= 0
  const bFuture = bd >= 0
  if (aFuture !== bFuture) return aFuture ? -1 : 1
  if (ad !== bd) return aFuture ? ad - bd : bd - ad

  const at = new Date(a.targetDate).getTime()
  const bt = new Date(b.targetDate).getTime()
  return aFuture ? at - bt : bt - at
}

export default function CountdownWidget({ data, onDataChange, onRemove, locked }: CountdownWidgetProps) {
  const { boardId } = useParams<{ boardId: string }>()
  const [now, setNow] = useState(() => new Date())

  const [title, setTitle] = useState('')
  const [dateValue, setDateValue] = useState('')
  const [allDay, setAllDay] = useState(true)
  const [color, setColor] = useState<CountdownColor>('amber')

  const [showImport, setShowImport] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [importCandidates, setImportCandidates] = useState<CalendarEvent[]>([])

  // 净化外部/持久化数据：丢弃非数组、缺失或不可解析 targetDate 的条目，
  // 避免脏数据（本地 API 零校验 / 手改 countdown.json）导致 date-fns format 抛错、
  // 在无 ErrorBoundary 时白屏整个看板。
  const items = useMemo<CountdownItem[]>(() => {
    const raw = Array.isArray(data.items) ? data.items : []
    return raw.filter(
      (it): it is CountdownItem =>
        !!it && typeof it.targetDate === 'string' && !Number.isNaN(new Date(it.targetDate).getTime())
    )
  }, [data.items])

  // 跟随时间实时更新：每 60 秒重算一次剩余量
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const sortedItems = useMemo(() => [...items].sort((a, b) => compareItems(a, b, now)), [items, now])

  const addItem = () => {
    const t = title.trim()
    if (!t || !dateValue) return
    const targetDate = allDay ? `${dateValue}T00:00:00` : dateValue
    const item: CountdownItem = {
      id: `countdown-${Date.now()}`,
      title: t,
      targetDate,
      allDay,
      color,
      pinned: false,
      createdAt: new Date().toISOString(),
    }
    onDataChange({ items: [item, ...items] })
    setTitle('')
    setDateValue('')
  }

  const removeItem = (id: string) => {
    onDataChange({ items: items.filter((i) => i.id !== id) })
  }

  const togglePin = (id: string) => {
    onDataChange({ items: items.map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i)) })
  }

  const handleAllDayToggle = (checked: boolean) => {
    setAllDay(checked)
    setDateValue((dv) => {
      if (!dv) return dv
      if (checked) return dv.slice(0, 10)
      return dv.length <= 10 ? `${dv}T09:00` : dv
    })
  }

  const canImport = !!window.electronAPI?.readWidgetData

  const openImport = async () => {
    setShowImport(true)
    if (!boardId || !window.electronAPI?.readWidgetData) return
    setImportLoading(true)
    try {
      const raw = await window.electronAPI.readWidgetData(boardId, 'calendar.json')
      const events = Array.isArray(raw) ? (raw as CalendarEvent[]) : []
      const linkedIds = new Set(items.map((i) => i.linkedEventId).filter((v): v is string => !!v))
      const todayKey = toDateKey(new Date())
      const candidates = events
        .filter((e) => e && e.id && e.date >= todayKey && !linkedIds.has(e.id))
        .sort((a, b) => a.date.localeCompare(b.date))
      setImportCandidates(candidates)
    } catch (err) {
      console.error('读取日历事件失败:', err)
      setImportCandidates([])
    } finally {
      setImportLoading(false)
    }
  }

  const importEvent = (event: CalendarEvent) => {
    const item: CountdownItem = {
      id: `countdown-${Date.now()}`,
      title: event.title,
      targetDate: `${event.date}T00:00:00`,
      allDay: true,
      color: 'blue',
      pinned: false,
      linkedEventId: event.id,
      createdAt: new Date().toISOString(),
    }
    onDataChange({ items: [item, ...items] })
    setImportCandidates((prev) => prev.filter((e) => e.id !== event.id))
  }

  return (
    <WidgetCard title="事件倒数" subtitle="重要日子" onRemove={onRemove} locked={locked}>
      {!locked && (
        <div className="mb-3 space-y-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
            placeholder="重要日子的标题"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <div className="flex items-center gap-2">
            <label className="flex flex-shrink-0 items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => handleAllDayToggle(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 accent-amber-500 dark:border-slate-600"
              />
              全天
            </label>
            <input
              type={allDay ? 'date' : 'datetime-local'}
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none transition-colors focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  title={c}
                  className={`h-5 w-5 rounded-full transition-transform ${COLOR_CLASSES[c].dot} ${
                    color === c
                      ? 'scale-110 ring-2 ring-slate-400 ring-offset-1 ring-offset-white dark:ring-slate-500 dark:ring-offset-slate-800'
                      : 'hover:scale-105'
                  }`}
                />
              ))}
            </div>
            <button
              onClick={addItem}
              className="flex-shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-amber-600"
            >
              添加
            </button>
          </div>

          {canImport && !showImport && (
            <button
              onClick={() => void openImport()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs text-slate-500 transition-colors hover:border-blue-400 hover:text-blue-600 dark:border-slate-600 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:text-blue-400"
            >
              <CalendarPlus size={12} /> 从日历导入
            </button>
          )}

          {showImport && (
            <div className="rounded-lg border border-dashed border-blue-200 bg-blue-50/50 p-2 dark:border-blue-800/60 dark:bg-blue-500/10">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-medium text-blue-600 dark:text-blue-300">从日历导入未来事件</span>
                <button
                  onClick={() => setShowImport(false)}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-700/50 dark:hover:text-slate-300"
                >
                  <X size={12} />
                </button>
              </div>
              {importLoading ? (
                <div className="py-2 text-center text-[11px] text-slate-400 dark:text-slate-400">加载中...</div>
              ) : importCandidates.length === 0 ? (
                <div className="py-2 text-center text-[11px] text-slate-400 dark:text-slate-400">没有可导入的未来日历事件</div>
              ) : (
                <div className="max-h-28 space-y-1 overflow-auto pr-0.5">
                  {importCandidates.map((ev) => (
                    <button
                      key={ev.id}
                      onClick={() => importEvent(ev)}
                      className="flex w-full items-center justify-between gap-2 rounded-md bg-white px-2 py-1 text-left text-[11px] transition-colors hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-blue-500/20"
                    >
                      <span className="truncate text-slate-600 dark:text-slate-300">{ev.title}</span>
                      <span className="flex-shrink-0 text-slate-400 dark:text-slate-400">{ev.date}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {sortedItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8">
          <Hourglass size={32} strokeWidth={1.5} className="text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm text-slate-400 dark:text-slate-400">还没有重要日子</p>
          <p className="mt-0.5 text-xs text-slate-300 dark:text-slate-600">添加一个开始倒数吧</p>
        </div>
      ) : (
        <div className="max-h-72 space-y-1.5 overflow-auto pr-1">
          {sortedItems.map((item) => {
            const remaining = computeRemaining(item, now)
            // 运行时数据可能带非法 color(CountdownColor 仅编译期约束),兜底到 amber
            const colorClasses = COLOR_CLASSES[item.color as CountdownColor] ?? COLOR_CLASSES.amber
            const ddayText = formatDDay(remaining.dayDiff)
            const ddayClass =
              remaining.phase === 'today'
                ? `${colorClasses.dot} text-white`
                : remaining.phase === 'past'
                  ? 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-400'
                  : `${colorClasses.badgeBg} ${colorClasses.badgeText}`
            const amountClass = remaining.phase === 'past' ? 'text-slate-400 dark:text-slate-400' : colorClasses.text

            return (
              <div
                key={item.id}
                className={`group relative flex items-center gap-2.5 rounded-xl border p-2.5 pl-3.5 transition-all ${
                  item.pinned
                    ? 'border-amber-200 bg-amber-50/40 shadow-sm dark:border-amber-800/60 dark:bg-amber-500/10'
                    : remaining.phase === 'past'
                      ? 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/60'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
                }`}
              >
                <span
                  className={`absolute bottom-2 left-0 top-2 w-1 rounded-full ${colorClasses.bar} ${
                    remaining.phase === 'past' ? 'opacity-40' : ''
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      title={item.title}
                      className={`truncate text-sm font-medium ${
                        remaining.phase === 'past' ? 'text-slate-400 dark:text-slate-400' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className={`flex-shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${ddayClass}`}>{ddayText}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    {remaining.phase === 'today' ? (
                      <span className={`text-sm font-bold ${amountClass}`}>就是今天</span>
                    ) : (
                      <>
                        <span className={`text-xs ${amountClass}`}>{remaining.phase === 'future' ? '还有' : '已过'}</span>
                        <span className={`text-xl font-bold leading-none tabular-nums ${amountClass}`}>{remaining.bigValue}</span>
                        <span className={`text-xs ${amountClass}`}>{remaining.bigUnit}</span>
                      </>
                    )}
                    <span className="ml-1.5 truncate text-[11px] text-slate-400 dark:text-slate-400">{formatTargetDate(item, now)}</span>
                  </div>
                </div>

                {!locked && (
                  <div className="flex flex-shrink-0 items-center gap-0.5">
                    <button
                      onClick={() => togglePin(item.id)}
                      title={item.pinned ? '取消置顶' : '置顶'}
                      className={`rounded-lg p-1 transition-all hover:bg-amber-50 dark:hover:bg-amber-500/10 ${
                        item.pinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Pin size={13} className={item.pinned ? 'fill-amber-500 text-amber-500' : 'text-slate-300 dark:text-slate-600'} />
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      title="删除"
                      className="rounded-lg p-1 opacity-0 transition-all hover:bg-rose-50 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 size={13} className="text-slate-300 hover:text-rose-400 dark:text-slate-600 dark:hover:text-rose-400" />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </WidgetCard>
  )
}
