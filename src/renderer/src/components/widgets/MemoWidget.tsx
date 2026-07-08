import WidgetCard from './WidgetCard'

interface MemoWidgetProps {
  memo: string
  onMemoChange: (value: string) => void
  onRemove?: () => void
  locked?: boolean
}

export default function MemoWidget({ memo = '', onMemoChange, onRemove, locked }: MemoWidgetProps) {
  const text = memo ?? ''
  return (
    <WidgetCard title="备忘录" subtitle={`${text.length} 字`} onRemove={onRemove} locked={locked}>
      <textarea
        value={text}
        onChange={(e) => onMemoChange(e.target.value)}
        placeholder="记录想法、会议要点、待跟进项..."
        className="min-h-[160px] w-full resize-none rounded-lg border border-slate-100 bg-slate-50/50 p-3 text-sm leading-6 text-slate-700 outline-none transition-colors focus:border-amber-300 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25"
      />
    </WidgetCard>
  )
}
