import { useState, type ReactNode } from 'react'
import { X, GripVertical, Copy, Check } from 'lucide-react'

interface WidgetCardProps {
  title: string
  subtitle?: string
  widgetKey?: string
  onRemove?: () => void
  children: ReactNode
  className?: string
  locked?: boolean
  /** 无边框模式，用于天气等自带背景的组件 */
  transparent?: boolean
}

export default function WidgetCard({
  title,
  subtitle,
  widgetKey,
  onRemove,
  children,
  className = '',
  locked = false,
  transparent = false,
}: WidgetCardProps) {
  const [copied, setCopied] = useState(false)

  const copyKey = () => {
    if (!widgetKey) return
    navigator.clipboard.writeText(widgetKey).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }).catch(() => {})
  }

  if (transparent) {
    return (
      <section className={`flex h-full flex-col overflow-hidden rounded-2xl ${className}`}>
        {children}
      </section>
    )
  }

  return (
    <section className={`flex h-full flex-col rounded-2xl border border-slate-200/60 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:shadow-lg dark:shadow-black/30 dark:hover:shadow-lg dark:hover:border-slate-700 ${className}`}>
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          {!locked && (
            <span className="widget-drag-handle cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing dark:text-slate-600 dark:hover:text-slate-400">
              <GripVertical size={14} />
            </span>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
              {widgetKey && (
                <button
                  onClick={copyKey}
                  className="flex items-center gap-0.5 rounded bg-slate-50 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                  title={`Key: ${widgetKey} (点击复制)`}
                >
                  {copied ? <Check size={8} className="text-emerald-500 dark:text-emerald-400" /> : <Copy size={8} />}
                  {widgetKey}
                </button>
              )}
            </div>
            {subtitle && <p className="text-[11px] text-slate-400 dark:text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {!locked && onRemove && (
          <button
            onClick={onRemove}
            className="flex h-5 w-5 items-center justify-center rounded text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-500 dark:text-slate-600 dark:hover:bg-slate-800/60 dark:hover:text-slate-400"
            title="移除"
          >
            <X size={12} />
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-4 pb-3">
        {children}
      </div>
    </section>
  )
}
