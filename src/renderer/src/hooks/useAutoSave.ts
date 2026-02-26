import { useState, useEffect, useRef, useCallback } from 'react'

type SaveStatus = 'saved' | 'saving' | 'unsaved'

interface UseAutoSaveOptions {
  content: string
  filename: string | null
  onSave: (content: string, filename?: string) => Promise<string>
  debounceMs?: number
  intervalMs?: number
}

export function useAutoSave({
  content,
  filename,
  onSave,
  debounceMs = 2000,
  intervalMs = 30000,
}: UseAutoSaveOptions) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
  const [currentFilename, setCurrentFilename] = useState<string | null>(filename)

  const debounceRef = useRef<NodeJS.Timeout | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastSavedContentRef = useRef<string>(content)
  const isFirstRender = useRef(true)
  const previousFilenameRef = useRef<string | null>(filename)

  const triggerSave = useCallback(async (): Promise<void> => {
    if (content === lastSavedContentRef.current && currentFilename) {
      return
    }

    setSaveStatus('saving')
    try {
      const savedFilename = await onSave(content, currentFilename || undefined)
      lastSavedContentRef.current = content
      setCurrentFilename(savedFilename)
      setLastSavedAt(new Date())
      setSaveStatus('saved')
    } catch (error) {
      console.error('Save failed:', error)
      setSaveStatus('unsaved')
    }
  }, [content, currentFilename, onSave])

  // 文件切换检测：取消待保存的内容，重置状态
  useEffect(() => {
    // 检测文件名是否变化（文件切换）
    if (previousFilenameRef.current !== filename) {
      console.log('[useAutoSave] File switched, canceling pending saves')

      // 取消待保存的定时器
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = null
      }

      // 重置状态
      lastSavedContentRef.current = content
      setCurrentFilename(filename)
      setSaveStatus('saved')

      // 更新引用
      previousFilenameRef.current = filename
    }
  }, [filename, content])

  // 防抖保存
  useEffect(() => {
    // 跳过首次渲染
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    // 内容变化时标记为未保存
    if (content !== lastSavedContentRef.current) {
      setSaveStatus('unsaved')
    }

    // 防抖保存
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      triggerSave()
    }, debounceMs)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [content, debounceMs, triggerSave])

  // 定时保存
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      if (saveStatus === 'unsaved') {
        triggerSave()
      }
    }, intervalMs)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [intervalMs, saveStatus, triggerSave])

  // 窗口关闭前保存
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'unsaved') {
        triggerSave()
        // 注意：现代浏览器不允许自定义确认消息
        e.preventDefault()
        e.returnValue = ''
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [saveStatus, triggerSave])

  // 手动保存快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        triggerSave()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [triggerSave])

  return {
    saveStatus,
    lastSavedAt,
    currentFilename,
    triggerSave,
  }
}
