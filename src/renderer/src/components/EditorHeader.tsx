import React from 'react'

interface EditorHeaderProps {
  filename: string | null
  saveStatus: 'saved' | 'saving' | 'unsaved'
  onClose: () => void
}

const statusConfig = {
  saved: { text: '已保存', color: 'text-green-500', dot: 'bg-green-500' },
  saving: { text: '保存中...', color: 'text-yellow-500', dot: 'bg-yellow-500' },
  unsaved: { text: '未保存', color: 'text-orange-500', dot: 'bg-orange-500' },
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  filename,
  saveStatus,
  onClose,
}) => {
  const status = statusConfig[saveStatus]

  return (
    <header className="h-12 bg-gray-800 text-white flex items-center justify-between px-4 drag-region">
      <div className="flex items-center gap-4">
        <h1 className="text-sm font-medium truncate max-w-md">
          {filename ? filename.replace('.md', '') : '新建笔记'}
        </h1>
        <div className={`flex items-center gap-1.5 text-xs ${status.color}`}>
          <span className={`w-2 h-2 rounded-full ${status.dot}`} />
          <span>{status.text}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 no-drag">
        <button
          onClick={onClose}
          className="w-8 h-8 hover:bg-red-600 rounded flex items-center justify-center transition-colors"
          title="关闭"
        >
          ×
        </button>
      </div>
    </header>
  )
}

export default EditorHeader
