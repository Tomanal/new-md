import { useState } from 'react'
import type { ReminderItem } from '../../types/board'
import { formatDateTime } from '../../utils/format'
import WidgetCard from './WidgetCard'

interface RemindersWidgetProps {
  reminders: ReminderItem[]
  onRemindersChange: (reminders: ReminderItem[]) => void
  onRemove?: () => void
  locked?: boolean
}

export default function RemindersWidget({ reminders, onRemindersChange, onRemove, locked }: RemindersWidgetProps) {
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')

  const addReminder = () => {
    if (!title.trim() || !time) return
    onRemindersChange([
      { id: `reminder-${Date.now()}`, title: title.trim(), dueAt: time, done: false },
      ...reminders,
    ])
    setTitle('')
    setTime('')
  }

  const toggle = (id: string) => {
    onRemindersChange(reminders.map((r) => (r.id === id ? { ...r, done: !r.done } : r)))
  }

  return (
    <WidgetCard title="事项提醒" subtitle="到期清单" onRemove={onRemove} locked={locked}>
      <div className="space-y-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addReminder()}
          placeholder="提醒内容"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none transition-colors focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
        />
        <div className="flex gap-2">
          <input
            type="datetime-local"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none transition-colors focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
          />
          <button onClick={addReminder} className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-400">
            添加
          </button>
        </div>
      </div>

      <div className="mt-3 max-h-64 space-y-1.5 overflow-auto pr-1">
        {reminders.map((item) => (
          <div key={item.id} className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 transition-shadow hover:shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => toggle(item.id)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-amber-500 dark:border-slate-600"
            />
            <div className="flex-1">
              <div className={`text-sm ${item.done ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-300'}`}>
                {item.title}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-400">{formatDateTime(item.dueAt)}</div>
            </div>
          </div>
        ))}
      </div>
    </WidgetCard>
  )
}
