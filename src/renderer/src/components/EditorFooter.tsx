import React from 'react'

interface EditorFooterProps {
  wordCount: number
  lastSavedAt: Date | null
}

export const EditorFooter: React.FC<EditorFooterProps> = ({
  wordCount,
  lastSavedAt,
}) => {
  const formatTime = (date: Date | null): string => {
    if (!date) return '未保存'
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  return (
    <footer className="h-8 bg-gray-100 border-t border-gray-200 flex items-center justify-between px-4 text-xs text-gray-600">
      <div className="flex items-center gap-4">
        <span>字数: {wordCount}</span>
      </div>
      <div>
        <span>最后保存: {formatTime(lastSavedAt)}</span>
      </div>
    </footer>
  )
}

export default EditorFooter
