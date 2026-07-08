import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../stores/app-store'
import { formatDateTime, formatBytes } from '../../utils/format'
import WidgetCard from './WidgetCard'
import { FileText, FolderOpen } from 'lucide-react'

interface RecentFilesWidgetProps {
  onRemove?: () => void
  locked?: boolean
}

export default function RecentFilesWidget({ onRemove, locked }: RecentFilesWidgetProps) {
  const notes = useAppStore((s) => s.notes)
  const navigate = useNavigate()

  const sorted = [...notes]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 10)

  return (
    <WidgetCard title="最近文件" subtitle={`${notes.length} 个笔记`} onRemove={onRemove} locked={locked}>
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-slate-300 dark:text-slate-600">
          <FolderOpen size={28} strokeWidth={1.5} />
          <p className="mt-2 text-xs text-slate-400 dark:text-slate-400">暂无笔记</p>
        </div>
      ) : (
        <div className="space-y-0.5">
          {sorted.map((note) => (
            <button
              key={note.filename}
              onClick={() => navigate(`/editor/${encodeURIComponent(note.filename)}`)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <FileText size={14} className="flex-shrink-0 text-slate-400 dark:text-slate-400" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm text-slate-700 dark:text-slate-300">{note.title || note.filename}</div>
                <div className="flex items-center gap-2 text-[10px] text-slate-400 dark:text-slate-400">
                  <span>{formatDateTime(note.updatedAt)}</span>
                  <span>{formatBytes(note.size)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </WidgetCard>
  )
}
