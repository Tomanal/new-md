import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  X,
  Palette,
  Database,
  Bot,
  Rss,
  Info,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  Copy,
  Check,
  HardDrive,
  Eye,
  EyeOff,
  Save,
  Loader2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react'
import { useAppStore } from '../stores/app-store'
import { formatBytes, formatDateTime } from '../utils/format'
import type { ThemeMode } from '../utils/theme'

type SectionId = 'appearance' | 'backup' | 'llm' | 'rss' | 'about'

const SECTIONS: Array<{ id: SectionId; label: string; icon: typeof Palette }> = [
  { id: 'appearance', label: '外观', icon: Palette },
  { id: 'backup', label: '数据与备份', icon: Database },
  { id: 'llm', label: 'LLM 配置', icon: Bot },
  { id: 'rss', label: '资讯智能体', icon: Rss },
  { id: 'about', label: '关于', icon: Info },
]

/** Inline feedback banner shown after an async settings action. */
type OpFeedback = { type: 'success' | 'error' | 'info'; message: string } | null

interface BackupStats {
  boards: number
  notes: number
  docs: number
  totalBytes: number
  lastBackupAt: string | null
}

interface RssAgentStatus {
  enabled: boolean
  lastRun: string
  archivedCount: number
  intervalMinutes: number
}

interface RssRunResult {
  archived: number
  skipped: number
  errors: number
}

export default function SettingsModal() {
  const { settingsOpen, setSettingsOpen } = useAppStore()
  const [section, setSection] = useState<SectionId>('appearance')

  const close = useCallback(() => setSettingsOpen(false), [setSettingsOpen])

  // Close on Esc while the modal is open.
  useEffect(() => {
    if (!settingsOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [settingsOpen, close])

  if (!settingsOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="设置"
        className="flex h-[600px] max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-700">
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">设置</h2>
          <button
            onClick={close}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300"
            title="关闭"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Left nav */}
          <nav className="w-44 flex-shrink-0 space-y-0.5 overflow-y-auto border-r border-slate-200/80 bg-slate-50/60 p-2 dark:border-slate-700 dark:bg-slate-900/40">
            {SECTIONS.map((s) => {
              const Icon = s.icon
              const active = section === s.id
              return (
                <button
                  key={s.id}
                  onClick={() => setSection(s.id)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                    active
                      ? 'bg-amber-50 font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-400'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <Icon size={15} className="flex-shrink-0" />
                  <span className="truncate">{s.label}</span>
                </button>
              )
            })}
          </nav>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {section === 'appearance' && <AppearanceSection />}
            {section === 'backup' && <BackupSection />}
            {section === 'llm' && <LLMSection />}
            {section === 'rss' && <RssAgentSection />}
            {section === 'about' && <AboutSection />}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Shared section title + one-line description. */
function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-4">
      <h3 className="mb-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  )
}

/** Small centered number/label tile used by the Backup and RSS Agent sections. */
function StatTile({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon?: typeof Clock
}) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-center dark:bg-slate-900/40">
      <div className="flex items-center justify-center gap-1 text-base font-semibold text-slate-800 dark:text-slate-100">
        {Icon && <Icon size={12} className="flex-shrink-0 text-slate-400" />}
        <span className="truncate">{value}</span>
      </div>
      <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-400">{label}</div>
    </div>
  )
}

/** Inline success / error / info banner for async action results. */
function FeedbackBanner({ feedback }: { feedback: OpFeedback }) {
  if (!feedback) return null
  const styles =
    feedback.type === 'success'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
      : feedback.type === 'error'
        ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
        : 'bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300'
  return (
    <div className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${styles}`}>
      {feedback.type === 'success' ? (
        <CheckCircle2 size={14} className="mt-0.5 flex-shrink-0" />
      ) : feedback.type === 'error' ? (
        <XCircle size={14} className="mt-0.5 flex-shrink-0" />
      ) : (
        <Info size={14} className="mt-0.5 flex-shrink-0" />
      )}
      <span className="break-all">{feedback.message}</span>
    </div>
  )
}

function AppearanceSection() {
  const { themeMode, setThemeMode } = useAppStore()

  const options: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
    { value: 'light', label: '浅色', icon: Sun },
    { value: 'dark', label: '深色', icon: Moon },
    { value: 'system', label: '跟随系统', icon: Monitor },
  ]

  return (
    <section>
      <SectionHeader
        title="外观"
        description="选择应用的浅色或深色主题，也可以跟随操作系统自动切换。"
      />

      <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1.5 dark:bg-slate-900/50">
        {options.map((opt) => {
          const Icon = opt.icon
          const active = themeMode === opt.value
          return (
            <button
              key={opt.value}
              onClick={() => setThemeMode(opt.value)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm transition-all ${
                active
                  ? 'bg-white font-medium text-amber-600 shadow-sm dark:bg-slate-700 dark:text-amber-400'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={15} />
              {opt.label}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function BackupSection() {
  const [stats, setStats] = useState<BackupStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [feedback, setFeedback] = useState<OpFeedback>(null)
  const [dirs, setDirs] = useState<{ notes: string; boards: string; docs: string } | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const loadStats = useCallback(() => {
    if (!window.electronAPI) {
      setLoadingStats(false)
      return
    }
    setLoadingStats(true)
    window.electronAPI
      .getBackupStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoadingStats(false))
  }, [])

  useEffect(() => {
    loadStats()
    if (!window.electronAPI) return
    Promise.all([
      window.electronAPI.getNotesDirectory(),
      window.electronAPI.getBoardsDirectory(),
      window.electronAPI.getDocsDirectory(),
    ])
      .then(([notes, boards, docs]) => setDirs({ notes, boards, docs }))
      .catch(() => {})
  }, [loadStats])

  const handleExport = useCallback(async () => {
    if (!window.electronAPI || exporting || importing) return
    setExporting(true)
    setFeedback(null)
    try {
      const result = await window.electronAPI.exportBackup()
      if (result.canceled) {
        setFeedback({ type: 'info', message: '已取消导出' })
      } else if (result.ok) {
        const size = result.bytes ? `（${formatBytes(result.bytes)}）` : ''
        setFeedback({ type: 'success', message: `导出成功：${result.path ?? ''}${size}` })
        loadStats()
      } else {
        setFeedback({ type: 'error', message: result.error || '导出失败' })
      }
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : '导出失败' })
    } finally {
      setExporting(false)
    }
  }, [exporting, importing, loadStats])

  const handleImport = useCallback(async () => {
    if (!window.electronAPI || importing || exporting) return
    if (!window.confirm('导入备份会覆盖当前数据（会先自动创建一份留底备份），确认继续吗？')) {
      return
    }
    setImporting(true)
    setFeedback(null)
    try {
      const result = await window.electronAPI.importBackup()
      if (result.canceled) {
        setFeedback({ type: 'info', message: '已取消导入' })
      } else if (result.ok) {
        const r = result.restored
        const base = r
          ? `恢复成功：看板 ${r.boards} 个、笔记 ${r.notes} 个、文档 ${r.docs} 个`
          : '恢复成功'
        setFeedback({
          type: 'success',
          message: result.safetyBackupPath
            ? `${base}。原数据已留底于：${result.safetyBackupPath}`
            : base,
        })
        loadStats()
        // Backup restore can touch every directory at once — proactively refresh
        // the app-wide lists instead of relying solely on the file watcher.
        void useAppStore.getState().fetchNotes()
        void useAppStore.getState().fetchBoards()
        window.dispatchEvent(new Event('docs-updated'))
      } else {
        setFeedback({ type: 'error', message: result.error || '导入失败' })
      }
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : '导入失败' })
    } finally {
      setImporting(false)
    }
  }, [importing, exporting, loadStats])

  const handleCopy = useCallback(async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1500)
    } catch {
      /* clipboard unavailable, ignore */
    }
  }, [])

  const dirRows = dirs
    ? [
        { key: 'notes', label: '笔记', path: dirs.notes },
        { key: 'boards', label: '看板', path: dirs.boards },
        { key: 'docs', label: '文档', path: dirs.docs },
      ]
    : []

  return (
    <section>
      <SectionHeader
        title="数据与备份"
        description="将全部看板、笔记与文档导出为备份文件，或从备份文件恢复。"
      />

      <div className="mb-3 grid grid-cols-3 gap-2">
        <StatTile label="看板" value={loadingStats ? '…' : String(stats?.boards ?? 0)} />
        <StatTile label="笔记" value={loadingStats ? '…' : String(stats?.notes ?? 0)} />
        <StatTile label="文档" value={loadingStats ? '…' : String(stats?.docs ?? 0)} />
      </div>
      <div className="mb-5 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500 dark:bg-slate-900/40 dark:text-slate-400">
        <span>总大小：{loadingStats ? '…' : formatBytes(stats?.totalBytes ?? 0)}</span>
        <span>
          上次备份：
          {loadingStats ? '…' : stats && stats.lastBackupAt ? formatDateTime(stats.lastBackupAt) : '从未备份'}
        </span>
      </div>

      <div className="mb-2 flex gap-2">
        <button
          onClick={() => void handleExport()}
          disabled={exporting || importing}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
        >
          {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          导出备份
        </button>
        <button
          onClick={() => void handleImport()}
          disabled={importing || exporting}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700/50"
        >
          {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          导入恢复
        </button>
      </div>
      <p className="mb-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
        <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
        导入会覆盖当前数据（恢复前会自动留底），请谨慎操作。
      </p>

      {feedback && (
        <div className="mb-4">
          <FeedbackBanner feedback={feedback} />
        </div>
      )}

      <div className="space-y-1.5 border-t border-slate-200/80 pt-4 dark:border-slate-700">
        <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">数据目录</p>
        {dirRows.map((row) => (
          <div
            key={row.key}
            className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 dark:bg-slate-900/40"
          >
            <HardDrive size={12} className="flex-shrink-0 text-slate-400" />
            <span className="w-8 flex-shrink-0 text-[11px] text-slate-400">{row.label}</span>
            <span
              className="min-w-0 flex-1 truncate text-[11px] text-slate-600 dark:text-slate-300"
              title={row.path}
            >
              {row.path}
            </span>
            <button
              onClick={() => void handleCopy(row.key, row.path)}
              className="flex-shrink-0 rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300"
              title="复制路径"
            >
              {copiedKey === row.key ? (
                <Check size={12} className="text-emerald-500" />
              ) : (
                <Copy size={12} />
              )}
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-500'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </span>
      {children}
    </label>
  )
}

function LLMSection() {
  const [endpoint, setEndpoint] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<OpFeedback>(null)

  useEffect(() => {
    if (!window.electronAPI) {
      setLoading(false)
      return
    }
    window.electronAPI
      .getLLMConfig()
      .then((config) => {
        if (config) {
          setEndpoint(config.endpoint)
          setApiKey(config.apiKey)
          setModel(config.model)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSave = useCallback(async () => {
    if (!window.electronAPI) return
    setSaving(true)
    setFeedback(null)
    try {
      await window.electronAPI.saveLLMConfig({
        endpoint: endpoint.trim(),
        apiKey: apiKey.trim(),
        model: model.trim(),
      })
      setFeedback({ type: 'success', message: '已保存' })
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : '保存失败' })
    } finally {
      setSaving(false)
    }
  }, [endpoint, apiKey, model])

  return (
    <section>
      <SectionHeader
        title="LLM 配置"
        description="配置兼容 OpenAI Chat Completions 格式的模型服务，用于笔记「整理为文档」与资讯智能体的内容筛选、归纳。未配置时会退化为简单的本地整理逻辑。"
      />

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-slate-400">
          <Loader2 size={14} className="animate-spin" /> 加载中…
        </div>
      ) : (
        <div className="space-y-3.5">
          <Field label="API 端点">
            <input
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="https://api.openai.com/v1/chat/completions"
              className={inputClass}
            />
          </Field>
          <Field label="API Key">
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className={`${inputClass} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                title={showKey ? '隐藏 API Key' : '显示 API Key'}
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </Field>
          <Field label="模型">
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="gpt-4o-mini"
              className={inputClass}
            />
          </Field>

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={() => void handleSave()}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              保存
            </button>
            {feedback && (
              <span
                className={`flex items-center gap-1 text-xs ${
                  feedback.type === 'success'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 size={13} />
                ) : (
                  <XCircle size={13} />
                )}
                {feedback.message}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function RssAgentSection() {
  const [status, setStatus] = useState<RssAgentStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [running, setRunning] = useState(false)
  const [runResult, setRunResult] = useState<RssRunResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadStatus = useCallback(() => {
    if (!window.electronAPI) {
      setLoading(false)
      return
    }
    window.electronAPI
      .getRssAgentStatus()
      .then(setStatus)
      .catch(() => setError('加载状态失败'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  const handleToggle = useCallback(async () => {
    if (!window.electronAPI || !status || toggling) return
    const next = !status.enabled
    setToggling(true)
    setStatus({ ...status, enabled: next })
    try {
      await window.electronAPI.setRssAgentEnabled(next)
    } catch {
      setStatus({ ...status, enabled: !next })
      setError('切换失败')
    } finally {
      setToggling(false)
    }
  }, [status, toggling])

  const handleRunNow = useCallback(async () => {
    if (!window.electronAPI || running) return
    setRunning(true)
    setRunResult(null)
    setError(null)
    try {
      const result = await window.electronAPI.runRssAgentNow()
      setRunResult(result)
      loadStatus()
    } catch {
      setError('运行失败')
    } finally {
      setRunning(false)
    }
  }, [running, loadStatus])

  return (
    <section>
      <SectionHeader
        title="资讯智能体"
        description="定时抓取订阅源，通过 LLM 筛选有价值的内容并自动归档到「资讯归档」文档库。"
      />

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-slate-400">
          <Loader2 size={14} className="animate-spin" /> 加载中…
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-900/40">
            <div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {status?.enabled ? '智能体已启用' : '智能体已停用'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                每 {status?.intervalMinutes ?? '-'} 分钟检查一次
              </div>
            </div>
            <button
              onClick={() => void handleToggle()}
              disabled={toggling}
              className={`relative h-6 w-11 flex-shrink-0 rounded-full transition-colors disabled:opacity-60 ${
                status?.enabled ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'
              }`}
              title={status?.enabled ? '点击停用' : '点击启用'}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  status?.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2">
            <StatTile label="已归档" value={String(status?.archivedCount ?? 0)} />
            <StatTile
              label="上次运行"
              value={status && status.lastRun ? formatDateTime(status.lastRun) : '从未运行'}
              icon={Clock}
            />
          </div>

          <button
            onClick={() => void handleRunNow()}
            disabled={running}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700/50"
          >
            {running ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            立即运行
          </button>

          {runResult && (
            <div className="mt-3">
              <FeedbackBanner
                feedback={{
                  type: 'success',
                  message: `已归档 ${runResult.archived} 篇，跳过 ${runResult.skipped} 篇，错误 ${runResult.errors} 个`,
                }}
              />
            </div>
          )}
          {error && (
            <div className="mt-3">
              <FeedbackBanner feedback={{ type: 'error', message: error }} />
            </div>
          )}
        </>
      )}
    </section>
  )
}

function AboutSection() {
  return (
    <section>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-lg font-bold text-white shadow-sm dark:text-slate-950">
          N
        </div>
        <div>
          <div className="text-base font-semibold text-slate-800 dark:text-slate-100">NewMD</div>
          <div className="text-xs text-slate-400 dark:text-slate-500">v0.1.0 · 智能看板笔记应用</div>
        </div>
      </div>

      <div className="space-y-2.5 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-900/40 dark:text-slate-300">
        <p>
          NewMD 是一款本地优先的桌面看板笔记应用，支持自由排布的看板组件、Markdown 笔记与文档归档。
        </p>
        <p>
          应用内置本地 API 服务，仅监听{' '}
          <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
            127.0.0.1:17634
          </code>
          ，供本机脚本或智能体读写看板与文档数据，不对公网开放。
        </p>
      </div>
    </section>
  )
}
