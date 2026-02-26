import { Check, Loader2, AlertCircle } from 'lucide-react'

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error'

interface SaveStatusIndicatorProps {
  status: SaveStatus
  lastSaved?: Date
}

export default function SaveStatusIndicator({ status, lastSaved }: SaveStatusIndicatorProps) {
  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
    if (diff < 86400000) return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    return date.toLocaleDateString('zh-CN')
  }

  const configs = {
    saved: {
      icon: <Check size={14} />,
      text: lastSaved ? `已保存 · ${formatTime(lastSaved)}` : '已保存',
      className: 'text-green-600 bg-green-50'
    },
    saving: {
      icon: <Loader2 size={14} className="animate-spin" />,
      text: '保存中...',
      className: 'text-blue-600 bg-blue-50'
    },
    unsaved: {
      icon: <AlertCircle size={14} />,
      text: '未保存',
      className: 'text-amber-600 bg-amber-50'
    },
    error: {
      icon: <AlertCircle size={14} />,
      text: '保存失败',
      className: 'text-red-600 bg-red-50'
    }
  }

  const config = configs[status]

  return (
    <div
      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${config.className}`}
    >
      {config.icon}
      <span>{config.text}</span>
    </div>
  )
}
