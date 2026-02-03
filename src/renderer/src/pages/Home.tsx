import { useState } from 'react'

function Home() {
  const [pingResult, setPingResult] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)

  const handlePing = async () => {
    setLoading(true)
    try {
      const result = await window.electronAPI.ping()
      setPingResult(result)
    } catch (error) {
      setPingResult('Error: ' + (error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateNote = async () => {
    setCreating(true)
    try {
      await window.electronAPI.createNote()
    } catch (error) {
      console.error('Failed to create note:', error)
      alert('创建笔记失败')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <h1 className="text-4xl font-bold text-gray-800 mb-4">
        Welcome to NewMD
      </h1>

      <p className="text-gray-600 mb-8 text-center">
        智能看板笔记应用
        <br />
        <span className="text-sm text-gray-500">
          Electron + Vite + React + TypeScript
        </span>
      </p>

      <div className="flex gap-4">
        <button
          onClick={handleCreateNote}
          disabled={creating}
          className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {creating ? '创建中...' : '新建笔记'}
        </button>

        <button
          onClick={handlePing}
          disabled={loading}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Testing...' : 'Test IPC Communication'}
        </button>
      </div>

      {pingResult && (
        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-700">
            <span className="font-semibold">IPC Result:</span> {pingResult}
          </p>
        </div>
      )}

      <div className="mt-12 text-sm text-gray-500 text-center">
        <p>Sprint 2: Markdown编辑器</p>
        <p className="mt-1">开发中...</p>
      </div>
    </div>
  )

export default Home
