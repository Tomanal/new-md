import React from 'react'

interface EditorFooterProps {
  wordCount: number
  lastSavedAt: Date | null
}

export const EditorFooter: React.FC<EditorFooterProps> = ({
  wordCount,
  lastSavedAt,
}) => {
  const timeText = lastSavedAt
    ? lastSavedAt.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '未保存'

  return (
    <footer className="h-8 bg-slate-100 border-t border-slate-200 flex items-center justify-between px-4 text-xs text-slate-600 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
      <span>字数: {wordCount}</span>
      <span>最后保存: {timeText}</span>
    </footer>
  )
}

export default EditorFooter
