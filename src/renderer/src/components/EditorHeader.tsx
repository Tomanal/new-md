import React from 'react'

interface EditorHeaderProps {
  filename: string | null
  saveStatus: 'saved' | 'saving' | 'unsaved'
  onClose: () => void
}

const statusConfig = {
  saved: { text: '已保存', color: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  saving: { text: '保存中', color: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  unsaved: { text: '未保存', color: 'text-rose-600 dark:text-rose-400', dot: 'bg-rose-500' },
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  filename,
  saveStatus,
  onClose,
}) => {
  const status = statusConfig[saveStatus]

  return (
    <header className="h-12 bg-slate-900 text-slate-100 flex items-center justify-between px-4 drag-region">
      <div className="flex items-center gap-4">
        <h1 className="text-sm font-medium truncate max-w-md">
          {filename ? filename.replace('.md', '') : '新建笔记'}
        </h1>
        <div className={`flex items-center gap-1.5 text-xs ${status.color}`}>
          <span className={`w-2 h-2 rounded-full ${status.dot}`} />
          <span>{status.text}</span>
        </div>
      </div>

      <div className="no-drag">
        <button
          onClick={onClose}
          className="w-8 h-8 hover:bg-rose-600 rounded flex items-center justify-center transition-colors"
          title="关闭"
        >
          ×
        </button>
      </div>
    </header>
  )
}

export default EditorHeader
