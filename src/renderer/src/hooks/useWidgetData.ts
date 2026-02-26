import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * Hook to load/save widget data via IPC with debounced saving
 * and automatic refresh on external file changes
 */
export function useWidgetData<T>(
  boardId: string | undefined,
  dataFile: string,
  fallback: T
): [T, (data: T) => void, boolean] {
  const [data, setData] = useState<T>(fallback)
  const [loading, setLoading] = useState(true)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>()
  const boardIdRef = useRef(boardId)
  const lastSaveRef = useRef<number>(0)
  boardIdRef.current = boardId

  const loadData = useCallback(() => {
    if (!boardId) return
    window.electronAPI
      .readWidgetData(boardId, dataFile)
      .then((raw) => {
        setData((raw ?? fallback) as T)
      })
      .catch(() => {
        setData(fallback)
      })
  }, [boardId, dataFile])

  useEffect(() => {
    if (!boardId) return
    setLoading(true)
    window.electronAPI
      .readWidgetData(boardId, dataFile)
      .then((raw) => {
        setData((raw ?? fallback) as T)
      })
      .catch(() => {
        setData(fallback)
      })
      .finally(() => setLoading(false))
  }, [boardId, dataFile])

  // Listen for external file changes and reload data
  useEffect(() => {
    if (!boardId || !window.electronAPI?.onFileChanged) return

    const cleanup = window.electronAPI.onFileChanged((event) => {
      // Normalize path for comparison: check if the changed file matches our dataFile
      const changedPath = event.filePath.replace(/\\/g, '/')
      if (changedPath.endsWith(`/${boardId}/${dataFile}`) || changedPath.endsWith(`\\${boardId}\\${dataFile}`)) {
        // Ignore changes from our own saves (within 2 seconds)
        if (Date.now() - lastSaveRef.current < 2000) return
        loadData()
      }
    })

    return cleanup
  }, [boardId, dataFile, loadData])

  const update = useCallback(
    (newData: T) => {
      setData(newData)
      lastSaveRef.current = Date.now()
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        const bid = boardIdRef.current
        if (bid) {
          lastSaveRef.current = Date.now()
          window.electronAPI.saveWidgetData(bid, dataFile, newData).catch(console.error)
        }
      }, 500)
    },
    [dataFile]
  )

  return [data, update, loading]
}
