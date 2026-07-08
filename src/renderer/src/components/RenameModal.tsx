import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

interface RenameModalProps {
  isOpen: boolean
  currentName: string
  onClose: () => void
  onConfirm: (newName: string) => void
}

export default function RenameModal({ isOpen, currentName, onClose, onConfirm }: RenameModalProps) {
  const [newName, setNewName] = useState(currentName)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setNewName(currentName)
      setError('')
      // Focus input and select filename without extension
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus()
          const nameWithoutExt = currentName.replace(/\.md$/, '')
          inputRef.current.setSelectionRange(0, nameWithoutExt.length)
        }
      }, 100)
    }
  }, [isOpen, currentName])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedName = newName.trim()

    // Validation
    if (!trimmedName) {
      setError('文件名不能为空')
      return
    }

    if (trimmedName === currentName) {
      onClose()
      return
    }

    // Ensure .md extension
    const finalName = trimmedName.endsWith('.md') ? trimmedName : `${trimmedName}.md`

    // Check for invalid characters
    if (/[<>:"/\\|?*]/.test(finalName)) {
      setError('文件名包含非法字符')
      return
    }

    onConfirm(finalName)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm dark:bg-black/60 dark:backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">重命名文件</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="filename" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              新文件名
            </label>
            <input
              ref={inputRef}
              id="filename"
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value)
                setError('')
              }}
              className={`w-full rounded-lg border ${
                error ? 'border-red-300' : 'border-slate-300 dark:border-slate-700'
              } px-3 py-2 text-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:ring-2 dark:focus:ring-blue-400/20`}
              placeholder="输入新文件名"
            />
            {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              文件名将自动添加 .md 扩展名（如未包含）
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700/50"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600 active:scale-95 dark:text-slate-950"
            >
              确认重命名
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
