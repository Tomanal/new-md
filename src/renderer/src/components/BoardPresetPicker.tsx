import { useState, useEffect } from 'react'
import type { BoardPreset } from '../types/board'
import { LayoutGrid, X } from 'lucide-react'

interface BoardPresetPickerProps {
  open: boolean
  onClose: () => void
  onConfirm: (name: string, presetId?: string) => void
}

export default function BoardPresetPicker({ open, onClose, onConfirm }: BoardPresetPickerProps) {
  const [presets, setPresets] = useState<BoardPreset[]>([])
  const [name, setName] = useState('')
  const [selectedPreset, setSelectedPreset] = useState<string | undefined>()

  useEffect(() => {
    if (open) {
      window.electronAPI.getBoardPresets().then(setPresets).catch(console.error)
      setName('')
      setSelectedPreset('personal-dashboard')
    }
  }, [open])

  if (!open) return null

  const handleConfirm = () => {
    if (!name.trim()) return
    onConfirm(name.trim(), selectedPreset)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/60" onClick={onClose}>
      <div
        className="w-[480px] rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">创建看板</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50">
            <X size={18} />
          </button>
        </div>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
          placeholder="看板名称"
          autoFocus
          className="mb-4 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none transition-colors focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
        />

        <div className="mb-4">
          <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">选择预设模板</p>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((preset) => (
              <button
                key={preset.id}
                onClick={() => setSelectedPreset(preset.id)}
                className={`rounded-xl border-2 p-3 text-left transition-all ${
                  selectedPreset === preset.id
                    ? 'border-amber-400 bg-amber-50 dark:border-amber-500 dark:bg-amber-500/10'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <LayoutGrid size={14} className={selectedPreset === preset.id ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'} />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{preset.name}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{preset.description}</p>
                <p className="mt-1 text-[11px] text-slate-400">{preset.widgets.length} 个组件</p>
              </button>
            ))}
            <button
              onClick={() => setSelectedPreset(undefined)}
              className={`rounded-xl border-2 p-3 text-left transition-all ${
                selectedPreset === undefined
                  ? 'border-amber-400 bg-amber-50 dark:border-amber-500 dark:bg-amber-500/10'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <LayoutGrid size={14} className={selectedPreset === undefined ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'} />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">空白看板</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">从零开始自定义</p>
              <p className="mt-1 text-[11px] text-slate-400">2 个基础组件</p>
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700/50"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            disabled={!name.trim()}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-600 disabled:opacity-50 dark:text-slate-950"
          >
            创建
          </button>
        </div>
      </div>
    </div>
  )
}
