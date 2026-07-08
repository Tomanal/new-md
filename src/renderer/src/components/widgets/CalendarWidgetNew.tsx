import { useMemo, useState } from 'react'
import type { CalendarEvent } from '../../types/board'
import { toDateKey } from '../../utils/format'
import WidgetCard from './WidgetCard'
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'

interface CalendarWidgetProps {
  events: CalendarEvent[]
  onEventsChange: (events: CalendarEvent[]) => void
  onRemove?: () => void
  locked?: boolean
}

export default function CalendarWidget({ events, onEventsChange, onRemove, locked }: CalendarWidgetProps) {
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()))
  const [eventTitle, setEventTitle] = useState('')

  const [viewYear, viewMonth] = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number)
    return [y, m]
  }, [selectedDate])

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth - 1, 1)
    const startOffset = firstDay.getDay()
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate()
    const days: Array<{ day: number; dateKey: string } | null> = []

    for (let i = 0; i < startOffset; i++) days.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      days.push({ day: d, dateKey })
    }
    return days
  }, [viewYear, viewMonth])

  const todayKey = toDateKey(new Date())
  const selectedDateEvents = useMemo(() => events.filter((e) => e.date === selectedDate), [events, selectedDate])
  const eventDateSet = useMemo(() => new Set(events.map((e) => e.date)), [events])

  const addEvent = () => {
    if (!eventTitle.trim()) return
    onEventsChange([{ id: `event-${Date.now()}`, title: eventTitle.trim(), date: selectedDate }, ...events])
    setEventTitle('')
  }

  const removeEvent = (id: string) => {
    onEventsChange(events.filter((e) => e.id !== id))
  }

  const navigateMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth - 1 + delta, 1)
    setSelectedDate(toDateKey(d))
  }

  return (
    <WidgetCard title="日历" subtitle="按日期管理事项" onRemove={onRemove} locked={locked}>
      {/* Month navigation */}
      <div className="mb-2 flex items-center justify-between">
        <button onClick={() => navigateMonth(-1)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300">
          <ChevronLeft size={14} />
        </button>
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{viewYear} 年 {viewMonth} 月</span>
        <button onClick={() => navigateMonth(1)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300">
          <ChevronRight size={14} />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 text-center text-[10px] font-medium text-slate-400 dark:text-slate-400">
        {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
          <div key={d} className="py-1">{d}</div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-px">
        {calendarDays.map((cell, i) => (
          <button
            key={i}
            disabled={!cell}
            onClick={() => cell && setSelectedDate(cell.dateKey)}
            className={`relative rounded py-1 text-xs transition-colors ${
              !cell
                ? ''
                : cell.dateKey === selectedDate
                  ? 'bg-amber-500 font-semibold text-white shadow-sm dark:bg-amber-500 dark:text-slate-950 dark:font-semibold dark:shadow-none'
                  : cell.dateKey === todayKey
                    ? 'bg-amber-50 font-medium text-amber-600 dark:bg-amber-500/15 dark:text-amber-400 dark:font-medium'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
            }`}
          >
            {cell?.day}
            {cell && eventDateSet.has(cell.dateKey) && cell.dateKey !== selectedDate && (
              <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-amber-400 dark:bg-amber-500" />
            )}
          </button>
        ))}
      </div>

      {/* Event input */}
      <div className="mt-2.5 flex gap-1.5">
        <input
          value={eventTitle}
          onChange={(e) => setEventTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addEvent()}
          placeholder={`${selectedDate.slice(5)} 添加事项`}
          className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
        />
        <button onClick={addEvent} className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-amber-600 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400">
          添加
        </button>
      </div>

      {/* Events for selected date */}
      <div className="mt-2 space-y-0.5">
        {selectedDateEvents.length === 0 && (
          <div className="py-1.5 text-center text-[11px] text-slate-400 dark:text-slate-400">该日期暂无事项</div>
        )}
        {selectedDateEvents.map((item) => (
          <div key={item.id} className="group flex items-center gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60">
            <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-400 dark:bg-amber-500" />
            <span className="flex-1 text-sm text-slate-700 dark:text-slate-300">{item.title}</span>
            <button
              onClick={() => removeEvent(item.id)}
              className="flex-shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Trash2 size={11} className="text-slate-300 hover:text-rose-400 dark:text-slate-600 dark:hover:text-rose-400" />
            </button>
          </div>
        ))}
      </div>
    </WidgetCard>
  )
}
