import { useState, useRef } from 'react'
import type { TodoItem, TodosData } from '../../types/board'
import { useAppStore } from '../../stores/app-store'
import WidgetCard from './WidgetCard'
import { Plus, Trash2, ListChecks, X } from 'lucide-react'

const GROUP_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4']

function getGroupColor(groups: string[], group: string): string {
  const idx = groups.indexOf(group)
  return idx >= 0 ? GROUP_COLORS[idx % GROUP_COLORS.length] : '#94a3b8'
}

interface TodosWidgetProps {
  data: TodosData
  onDataChange: (data: TodosData) => void
  onRemove?: () => void
  locked?: boolean
}

export default function TodosWidget({ data, onDataChange, onRemove, locked }: TodosWidgetProps) {
  const isDark = useAppStore((s) => s.isDark)
  const { groups, items } = data
  const [title, setTitle] = useState('')
  const [activeGroup, setActiveGroup] = useState<string | null>(null) // null = 全部
  const [showNewGroup, setShowNewGroup] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const newGroupRef = useRef<HTMLInputElement>(null)

  // 当前筛选后的待办
  const filtered = activeGroup ? items.filter((t) => t.group === activeGroup) : items
  const doneCount = filtered.filter((t) => t.done).length
  const total = filtered.length
  const progress = total > 0 ? (doneCount / total) * 100 : 0

  // 完成项排底部
  const sorted = [...filtered].sort((a, b) => {
    if (a.done === b.done) return 0
    return a.done ? 1 : -1
  })

  const addTodo = () => {
    if (!title.trim()) return
    const item: TodoItem = {
      id: `todo-${Date.now()}`,
      title: title.trim(),
      done: false,
      group: activeGroup || undefined,
      createdAt: new Date().toISOString(),
    }
    onDataChange({ ...data, items: [item, ...items] })
    setTitle('')
  }

  const toggle = (id: string) => {
    onDataChange({ ...data, items: items.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })
  }

  const remove = (id: string) => {
    onDataChange({ ...data, items: items.filter((t) => t.id !== id) })
  }

  const addGroup = () => {
    const name = newGroupName.trim()
    if (!name || groups.includes(name)) return
    onDataChange({ ...data, groups: [...groups, name] })
    setNewGroupName('')
    setShowNewGroup(false)
    setActiveGroup(name)
  }

  const removeGroup = (group: string) => {
    onDataChange({
      groups: groups.filter((g) => g !== group),
      items: items.map((t) => (t.group === group ? { ...t, group: undefined } : t)),
    })
    if (activeGroup === group) setActiveGroup(null)
  }

  // 每个分组的待办数
  const groupCounts = (g: string) => items.filter((t) => t.group === g && !t.done).length

  return (
    <WidgetCard
      title="待办事项"
      subtitle={total > 0 ? `${doneCount}/${total} 已完成` : undefined}
      onRemove={onRemove}
      locked={locked}
    >
      {/* 标签栏 */}
      <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
        {/* 全部 tab */}
        <button
          onClick={() => setActiveGroup(null)}
          className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-all ${
            activeGroup === null
              ? 'bg-amber-500 text-white shadow-sm shadow-amber-200 dark:text-slate-950 dark:shadow-none'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-600/60'
          }`}
        >
          全部
          <span className="ml-1 opacity-70">{items.filter((t) => !t.done).length}</span>
        </button>

        {/* 分组 tabs */}
        {groups.map((group) => (
          <button
            key={group}
            onClick={() => setActiveGroup(group)}
            onContextMenu={(e) => {
              e.preventDefault()
              if (confirm(`删除分组「${group}」？（待办项不会被删除）`)) removeGroup(group)
            }}
            className={`group/tab flex flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
              activeGroup === group
                ? 'text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-600/60'
            }`}
            style={
              activeGroup === group
                ? { backgroundColor: getGroupColor(groups, group), ...(isDark ? { color: '#020617' } : {}) }
                : undefined
            }
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: getGroupColor(groups, group) }}
            />
            {group}
            <span className="opacity-70">{groupCounts(group)}</span>
          </button>
        ))}

        {/* 新建分组 */}
        {showNewGroup ? (
          <div className="flex flex-shrink-0 items-center gap-1">
            <input
              ref={newGroupRef}
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addGroup()
                if (e.key === 'Escape') { setShowNewGroup(false); setNewGroupName('') }
              }}
              placeholder="分组名"
              autoFocus
              className="w-16 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-xs outline-none focus:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
            />
            <button onClick={addGroup} className="rounded-full bg-amber-500 p-1 text-white dark:text-slate-950">
              <Plus size={10} />
            </button>
            <button onClick={() => { setShowNewGroup(false); setNewGroupName('') }} className="rounded-full p-1 text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200">
              <X size={10} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => { setShowNewGroup(true); setTimeout(() => newGroupRef.current?.focus(), 50) }}
            className="flex flex-shrink-0 items-center gap-0.5 rounded-full border border-dashed border-slate-300 px-2 py-1 text-xs text-slate-400 transition-all hover:border-amber-400 hover:text-amber-500 dark:border-slate-600 dark:text-slate-400 dark:hover:border-amber-500 dark:hover:text-amber-400"
          >
            <Plus size={10} />
          </button>
        )}
      </div>

      {/* 进度区域 */}
      {total > 0 && (
        <div className="mb-3 flex items-center gap-3">
          <div className="flex-1">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  progress === 100
                    ? 'bg-gradient-to-r from-emerald-400 to-emerald-500'
                    : 'bg-gradient-to-r from-amber-400 to-orange-400'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <span className={`text-xs font-semibold tabular-nums ${
            progress === 100 ? 'text-emerald-500 dark:text-emerald-400' : 'text-amber-500 dark:text-amber-400'
          }`}>
            {Math.round(progress)}%
          </span>
        </div>
      )}

      {/* 输入区 */}
      <div className="mb-3 flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addTodo()}
          placeholder={activeGroup ? `添加到「${activeGroup}」...` : '输入待办事项...'}
          className="w-full flex-1 rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-3 pr-3 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
        />
        <button
          onClick={addTodo}
          className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2 text-sm font-medium text-white shadow-sm transition-all hover:shadow-md active:scale-95 dark:text-slate-950"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* 列表 */}
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8">
          <div className="relative">
            <div className="absolute -inset-2 rounded-full bg-slate-100/80 blur-md dark:bg-slate-800/60" />
            <ListChecks size={36} className="relative text-slate-300 dark:text-slate-600" strokeWidth={1.5} />
          </div>
          <p className="mt-3 text-sm text-slate-400 dark:text-slate-400">
            {activeGroup ? `「${activeGroup}」暂无待办` : '暂无待办事项'}
          </p>
          <p className="mt-0.5 text-xs text-slate-300 dark:text-slate-600">添加你的第一个待办</p>
        </div>
      ) : (
        <div className="space-y-1">
          {sorted.map((item, index) => {
            const isFirstDone = item.done && (index === 0 || !sorted[index - 1].done)
            const color = item.group ? getGroupColor(groups, item.group) : undefined
            return (
              <div key={item.id}>
                {isFirstDone && sorted.some((t) => !t.done) && (
                  <div className="my-2 flex items-center gap-2 px-1">
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    <span className="text-[10px] font-medium text-slate-300 dark:text-slate-600">已完成</span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>
                )}
                <div
                  className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-all ${
                    item.done ? 'opacity-60' : 'hover:bg-amber-50/50 dark:hover:bg-amber-500/10'
                  }`}
                >
                  <button
                    onClick={() => toggle(item.id)}
                    className="flex-shrink-0 transition-transform active:scale-90"
                  >
                    <div
                      className={`flex h-[18px] w-[18px] items-center justify-center rounded-md border-2 transition-all ${
                        item.done
                          ? 'border-emerald-400 bg-emerald-400 shadow-sm shadow-emerald-200 dark:shadow-none'
                          : 'border-slate-300 hover:border-amber-400 hover:shadow-sm hover:shadow-amber-100 dark:border-slate-600 dark:hover:shadow-none'
                      }`}
                    >
                      {item.done && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                  </button>
                  <span
                    className={`flex-1 text-sm leading-snug transition-all ${
                      item.done ? 'text-slate-400 line-through decoration-slate-300 dark:text-slate-400 dark:decoration-slate-600' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.title}
                  </span>
                  {/* 分组标签（全部 tab 下显示） */}
                  {!activeGroup && item.group && color && (
                    <span className="flex flex-shrink-0 items-center gap-1 rounded-full bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
                      {item.group}
                    </span>
                  )}
                  <button
                    onClick={() => remove(item.id)}
                    className="flex-shrink-0 rounded-lg p-1 opacity-0 transition-all hover:bg-rose-50 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 size={12} className="text-slate-300 transition-colors hover:text-rose-400 dark:text-slate-600 dark:hover:text-rose-400" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </WidgetCard>
  )
}
