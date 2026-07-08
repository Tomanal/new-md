import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, Settings, Plus, Trash2, Rss, X, Bot, Power, GripVertical } from 'lucide-react'
import type { RssFeedData, RssFeedItem, RssFeedSource } from '../../types/board'
import ArticleReader from '../ArticleReader'

const DEFAULT_SOURCES: RssFeedSource[] = [
  { name: 'AI 精选', url: 'https://www.bestblogs.dev/zh/feeds/rss?category=ai&minScore=80', enabled: true },
  { name: '编程技术', url: 'https://www.bestblogs.dev/zh/feeds/rss?category=programming&minScore=80', enabled: true },
  { name: '产品设计', url: 'https://www.bestblogs.dev/zh/feeds/rss?category=product&minScore=80', enabled: false },
  { name: 'Hugging Face', url: 'https://huggingface.co/blog/feed.xml', enabled: true },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/tag/artificial-intelligence/feed/', enabled: true },
  { name: 'MIT AI News', url: 'https://news.mit.edu/topic/mitartificial-intelligence2-rss.xml', enabled: true },
  { name: 'NVIDIA AI Blog', url: 'https://developer.nvidia.com/blog/feed', enabled: false },
  { name: 'Wired AI', url: 'https://www.wired.com/feed/tag/ai/latest/rss', enabled: false },
]

interface Props {
  data: RssFeedData
  onDataChange: (data: RssFeedData) => void
  onRemove: () => void
  locked: boolean
}

export default function RssFeedWidget({ data, onDataChange, onRemove: _onRemove, locked }: Props) {
  const [loading, setLoading] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [selectedArticle, setSelectedArticle] = useState<RssFeedItem | null>(null)
  const [newSourceName, setNewSourceName] = useState('')
  const [newSourceUrl, setNewSourceUrl] = useState('')
  const [agentStatus, setAgentStatus] = useState<{ enabled: boolean; lastRun: string; archivedCount: number } | null>(null)
  const [agentRunning, setAgentRunning] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval>>()

  const sources = data.sources?.length ? data.sources : DEFAULT_SOURCES
  const items = data.items ?? []
  const refreshInterval = data.refreshInterval ?? 30
  const maxItems = data.maxItems ?? 50

  const fetchAll = useCallback(async () => {
    if (!window.electronAPI?.fetchRssFeed) return
    setLoading(true)
    try {
      const enabledSources = sources.filter(s => s.enabled)
      const results = await Promise.allSettled(
        enabledSources.map(async (src) => {
          const items = await window.electronAPI.fetchRssFeed(src.url)
          return items.map((it: RssFeedItem) => ({ ...it, source: src.name }))
        })
      )
      const allItems: RssFeedItem[] = []
      for (const r of results) {
        if (r.status === 'fulfilled') allItems.push(...r.value)
      }
      // 按时间排序，去重
      const seen = new Set<string>()
      const unique = allItems.filter(it => {
        const key = it.link || it.title
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      unique.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime())

      onDataChange({
        ...data,
        sources,
        items: unique.slice(0, maxItems),
        lastFetch: new Date().toISOString(),
      })
    } catch (err) {
      console.error('RSS fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [sources, maxItems, data, onDataChange])

  // 首次加载 + 定时刷新
  useEffect(() => {
    if (!data.lastFetch || Date.now() - new Date(data.lastFetch).getTime() > refreshInterval * 60 * 1000) {
      fetchAll()
    }
    timerRef.current = setInterval(fetchAll, refreshInterval * 60 * 1000)
    return () => clearInterval(timerRef.current)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleAddSource = () => {
    const url = newSourceUrl.trim()
    const name = newSourceName.trim() || new URL(url).hostname
    if (!url) return
    onDataChange({
      ...data,
      sources: [...sources, { name, url, enabled: true }],
    })
    setNewSourceName('')
    setNewSourceUrl('')
  }

  const handleRemoveSource = (idx: number) => {
    const next = sources.filter((_, i) => i !== idx)
    onDataChange({ ...data, sources: next })
  }

  const loadAgentStatus = useCallback(async () => {
    if (window.electronAPI?.getRssAgentStatus) {
      const status = await window.electronAPI.getRssAgentStatus()
      setAgentStatus(status)
    }
  }, [])

  const handleToggleAgent = async () => {
    if (!agentStatus || !window.electronAPI?.setRssAgentEnabled) return
    await window.electronAPI.setRssAgentEnabled(!agentStatus.enabled)
    await loadAgentStatus()
  }

  const handleRunAgentNow = async () => {
    if (!window.electronAPI?.runRssAgentNow) return
    setAgentRunning(true)
    try {
      await window.electronAPI.runRssAgentNow()
      await loadAgentStatus()
    } finally {
      setAgentRunning(false)
    }
  }

  const handleToggleSource = (idx: number) => {
    const next = sources.map((s, i) => i === idx ? { ...s, enabled: !s.enabled } : s)
    onDataChange({ ...data, sources: next })
  }

  const formatTime = (dateStr: string) => {
    if (!dateStr) return ''
    try {
      const d = new Date(dateStr)
      const now = new Date()
      const diff = now.getTime() - d.getTime()
      if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
      if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
      return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
    } catch { return '' }
  }

  // Settings panel
  if (showSettings) {
    // 进入设置时加载智能体状态
    if (!agentStatus) loadAgentStatus()

    return (
      <div className="flex h-full flex-col p-3">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">订阅源管理</span>
          <button onClick={() => setShowSettings(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:text-slate-500 dark:hover:bg-slate-800">
            <X size={14} />
          </button>
        </div>

        <div className="flex-1 space-y-1.5 overflow-auto">
          {sources.map((src, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 dark:bg-slate-800/60">
              <input
                type="checkbox"
                checked={src.enabled}
                onChange={() => handleToggleSource(i)}
                className="h-3.5 w-3.5 rounded accent-blue-500"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">{src.name}</div>
                <div className="truncate text-[10px] text-slate-400 dark:text-slate-400">{src.url}</div>
              </div>
              <button onClick={() => handleRemoveSource(i)} className="flex-shrink-0 text-slate-300 hover:text-rose-500 dark:text-slate-600 dark:hover:text-rose-400">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 dark:border-slate-800">
          <input
            value={newSourceName}
            onChange={e => setNewSourceName(e.target.value)}
            placeholder="名称（选填）"
            className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
          />
          <div className="flex gap-1">
            <input
              value={newSourceUrl}
              onChange={e => setNewSourceUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddSource()}
              placeholder="RSS 订阅地址"
              className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
            />
            <button
              onClick={handleAddSource}
              disabled={!newSourceUrl.trim()}
              className="rounded bg-blue-500 px-2 py-1 text-xs text-white hover:bg-blue-600 disabled:opacity-40 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>

        {/* 智能体控制 */}
        <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Bot size={13} className="text-violet-500 dark:text-violet-400" />
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">自动归档智能体</span>
            </div>
            <button
              onClick={() => void handleToggleAgent()}
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] transition-colors ${
                agentStatus?.enabled
                  ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400 dark:hover:bg-emerald-500/25'
                  : 'bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:hover:bg-slate-700'
              }`}
            >
              <Power size={10} />
              {agentStatus?.enabled ? '运行中' : '已关闭'}
            </button>
          </div>
          {agentStatus && (
            <div className="space-y-1 text-[10px] text-slate-400 dark:text-slate-400">
              <div>已归档 {agentStatus.archivedCount} 篇 · 每小时自动执行</div>
              {agentStatus.lastRun && <div>上次运行: {formatTime(agentStatus.lastRun)}</div>}
            </div>
          )}
          <button
            onClick={() => void handleRunAgentNow()}
            disabled={agentRunning}
            className="w-full rounded bg-violet-50 px-2 py-1 text-[11px] text-violet-600 hover:bg-violet-100 disabled:opacity-40 dark:bg-violet-500/15 dark:text-violet-400 dark:hover:bg-violet-500/25"
          >
            {agentRunning ? '归档中...' : '立即执行一次'}
          </button>
        </div>
      </div>
    )
  }

  // Main feed view
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200/60 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-lg dark:shadow-black/30">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-1.5 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-400">
          {!locked && (
            <span className="widget-drag-handle cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing dark:text-slate-600 dark:hover:text-slate-400">
              <GripVertical size={14} />
            </span>
          )}
          <Rss size={12} className="text-orange-400 dark:text-orange-400" />
          {data.lastFetch && <span>更新于 {formatTime(data.lastFetch)}</span>}
          {!data.lastFetch && <span>未加载</span>}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => void fetchAll()}
            disabled={loading}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            title="刷新"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
          {!locked && (
            <button
              onClick={() => setShowSettings(true)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
              title="设置"
            >
              <Settings size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Feed list */}
      <div className="flex-1 overflow-auto">
        {items.length === 0 && !loading && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
            <Rss size={24} />
            <span className="text-xs">暂无资讯</span>
            <button
              onClick={() => void fetchAll()}
              className="rounded bg-blue-50 px-3 py-1 text-xs text-blue-600 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-400 dark:hover:bg-blue-500/25"
            >
              立即加载
            </button>
          </div>
        )}
        {loading && items.length === 0 && (
          <div className="flex h-full items-center justify-center text-xs text-slate-400 dark:text-slate-500">
            <RefreshCw size={14} className="mr-1.5 animate-spin" /> 加载中...
          </div>
        )}
        {items.map((item, i) => (
          <div
            key={`${item.link}-${i}`}
            className="group cursor-pointer border-b border-slate-50 px-3 py-2 transition-colors hover:bg-blue-50/40 dark:border-slate-800/60 dark:hover:bg-blue-500/10"
            onClick={() => setSelectedArticle(item)}
          >
            <div className="flex items-start gap-1.5">
              <div className="min-w-0 flex-1">
                <span className="text-sm leading-snug text-slate-700 group-hover:text-blue-600 dark:text-slate-300 dark:group-hover:text-blue-400">
                  {item.title}
                </span>
                {item.description && (
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-400 dark:text-slate-400">
                    {item.description}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-300 dark:text-slate-500">
              {item.source && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-500 dark:bg-slate-800 dark:text-slate-400">{item.source}</span>}
              {item.category && <span>{item.category}</span>}
              {item.pubDate && <span>{formatTime(item.pubDate)}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Article Reader */}
      {selectedArticle && (
        <ArticleReader article={selectedArticle} onClose={() => setSelectedArticle(null)} />
      )}
    </div>
  )
}
