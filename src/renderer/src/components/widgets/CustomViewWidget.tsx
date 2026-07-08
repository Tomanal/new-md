import { useState } from 'react'
import type { CustomViewItem, CustomViewData } from '../../types/board'
import { formatDateTime } from '../../utils/format'
import WidgetCard from './WidgetCard'
import { useAppStore } from '../../stores/app-store'
import { Trash2, ExternalLink, Bot, Bookmark, Plus, X, FileText } from 'lucide-react'

const TAG_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4']

interface CustomViewWidgetProps {
  data: CustomViewData
  onDataChange: (data: CustomViewData) => void
  onRemove?: () => void
  locked?: boolean
  widgetKey?: string
}

export default function CustomViewWidget({ data, onDataChange, onRemove, locked, widgetKey }: CustomViewWidgetProps) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [addingTag, setAddingTag] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [organizing, setOrganizing] = useState(false)
  const [organizeMsg, setOrganizeMsg] = useState('')
  // 深色下,内联 hex 底色上的 text-white 对比不足(与 TodosWidget 分组色同类问题):
  // 内联样式无法用 dark: 覆盖,故读 isDark 在深色时改用 slate-950 文字。
  const isDark = useAppStore((s) => s.isDark)

  const { tags, items } = data

  const getTagColor = (tag: string) => {
    const idx = tags.indexOf(tag)
    return idx >= 0 ? TAG_COLORS[idx % TAG_COLORS.length] : '#94a3b8'
  }

  const filteredItems = activeTag
    ? items.filter((i) => i.category === activeTag)
    : items

  const addItem = () => {
    if (!title.trim()) return
    const item: CustomViewItem = {
      id: `cv-${Date.now()}`,
      title: title.trim(),
      url: url.trim() || undefined,
      category: activeTag || undefined,
      source: 'manual',
      createdAt: new Date().toISOString(),
    }
    onDataChange({ ...data, items: [item, ...items] })
    setTitle('')
    setUrl('')
  }

  const removeItem = (id: string) => {
    onDataChange({ ...data, items: items.filter((i) => i.id !== id) })
  }

  const addTag = () => {
    const name = newTagName.trim()
    if (!name || tags.includes(name)) return
    onDataChange({ ...data, tags: [...tags, name] })
    setNewTagName('')
    setAddingTag(false)
    setActiveTag(name)
  }

  const removeTag = (tag: string, e: React.MouseEvent) => {
    e.preventDefault()
    // 移除标签，条目的 category 清空
    const newItems = items.map((i) => i.category === tag ? { ...i, category: undefined } : i)
    onDataChange({ tags: tags.filter((t) => t !== tag), items: newItems })
    if (activeTag === tag) setActiveTag(null)
  }

  const organizeToDoc = async () => {
    if (items.length === 0 || organizing) return
    setOrganizing(true)
    try {
      const content = items.map((i) => {
        let line = `- ${i.title}`
        if (i.category) line += `（${i.category}）`
        if (i.url) line += `\n  链接: ${i.url}`
        if (i.content) line += `\n  ${i.content}`
        return line
      }).join('\n')
      const filename = await window.electronAPI.organizeContent('资讯整理', content)
      setOrganizeMsg(`已整理为文档: ${filename}`)
      setTimeout(() => setOrganizeMsg(''), 4000)
    } catch {
      setOrganizeMsg('整理失败')
      setTimeout(() => setOrganizeMsg(''), 3000)
    } finally {
      setOrganizing(false)
    }
  }

  return (
    <WidgetCard title="信息看板" subtitle={`${items.length} 条收藏`} onRemove={onRemove} locked={locked} widgetKey={widgetKey}>
      {/* 标签栏 */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setActiveTag(null)}
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
            activeTag === null
              ? 'bg-slate-700 text-white shadow-sm'
              : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-600/60'
          }`}
        >
          全部
        </button>
        {tags.map((tag) => (
          <button
            key={tag}
            onClick={() => setActiveTag(activeTag === tag ? null : tag)}
            onContextMenu={(e) => removeTag(tag, e)}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
              activeTag === tag
                ? 'text-white shadow-sm'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-600/60'
            }`}
            style={activeTag === tag ? { backgroundColor: getTagColor(tag), ...(isDark ? { color: '#020617' } : {}) } : undefined}
            title="右键删除标签"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: getTagColor(tag) }}
            />
            {tag}
          </button>
        ))}
        {addingTag ? (
          <div className="flex items-center gap-1">
            <input
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTag()
                if (e.key === 'Escape') { setAddingTag(false); setNewTagName('') }
              }}
              autoFocus
              placeholder="标签名"
              className="w-16 rounded-full border border-slate-200 px-2 py-0.5 text-[11px] outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
            />
            <button onClick={addTag} className="rounded-full p-0.5 text-emerald-500 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10">
              <Plus size={12} />
            </button>
            <button onClick={() => { setAddingTag(false); setNewTagName('') }} className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60">
              <X size={12} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAddingTag(true)}
            className="flex items-center gap-0.5 rounded-full border border-dashed border-slate-300 px-2 py-1 text-[11px] text-slate-400 transition-all hover:border-amber-400 hover:text-amber-500 dark:border-slate-600 dark:text-slate-400 dark:hover:border-amber-500 dark:hover:text-amber-400"
          >
            <Plus size={10} /> 标签
          </button>
        )}
      </div>

      {/* 输入区 */}
      <div className="mb-3 space-y-1.5">
        <div className="flex gap-1.5">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
            placeholder="标题"
            className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
          />
          <button onClick={addItem} className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-400">
            添加
          </button>
        </div>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="URL（可选）"
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
        />
      </div>

      {/* 整理按钮 */}
      {items.length > 0 && (
        <div className="mb-3 flex items-center gap-2">
          <button
            onClick={() => void organizeToDoc()}
            disabled={organizing}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500 transition-all hover:border-emerald-300 hover:text-emerald-600 hover:shadow-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
          >
            <FileText size={12} /> {organizing ? '整理中...' : '整理为文档'}
          </button>
          {organizeMsg && (
            <span className="text-[10px] font-medium text-emerald-500 dark:text-emerald-400">{organizeMsg}</span>
          )}
        </div>
      )}

      {/* 卡片列表 */}
      <div className="max-h-72 space-y-1.5 overflow-auto pr-0.5">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-slate-300 dark:text-slate-600">
            <Bookmark size={28} strokeWidth={1.5} />
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-400">
              {activeTag ? `"${activeTag}" 下暂无内容` : '收藏资讯、链接和笔记'}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-xl border border-slate-200 bg-white p-2.5 transition-all hover:border-slate-300 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"
            >
              {/* 左侧标签色条 */}
              {item.category && tags.includes(item.category) && (
                <div
                  className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full"
                  style={{ backgroundColor: getTagColor(item.category) }}
                />
              )}

              <div className={item.category && tags.includes(item.category) ? 'pl-2' : ''}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {item.source === 'agent' && <Bot size={11} className="flex-shrink-0 text-purple-400" />}
                      <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">{item.title}</span>
                    </div>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 flex items-center gap-0.5 text-[11px] text-blue-400 hover:text-blue-500 dark:hover:text-blue-300"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink size={9} />
                        <span className="truncate">{item.url}</span>
                      </a>
                    )}
                    {item.content && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{item.content}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="flex-shrink-0 rounded-lg p-1 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 size={12} className="text-slate-300 hover:text-rose-400 dark:text-slate-600 dark:hover:text-rose-400" />
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400 dark:text-slate-400">
                  {item.category && (
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[9px] font-medium text-white"
                      style={{ backgroundColor: getTagColor(item.category), ...(isDark ? { color: '#020617' } : {}) }}
                    >
                      {item.category}
                    </span>
                  )}
                  <span>{formatDateTime(item.createdAt)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </WidgetCard>
  )
}
