import React, { useState, useEffect, useCallback } from 'react'
import MDEditor from '@uiw/react-md-editor'
import { useParams, useNavigate } from 'react-router-dom'
import { EditorHeader } from '../components/EditorHeader'
import { EditorFooter } from '../components/EditorFooter'
import { useAutoSave } from '../hooks/useAutoSave'
import './Editor.css'

export const Editor: React.FC = () => {
  const { noteId } = useParams<{ noteId: string }>()
  const navigate = useNavigate()

  const [content, setContent] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 保存处理函数
  const handleSave = useCallback(
    async (data: string, filename?: string): Promise<string> => {
      if (filename) {
        await window.electronAPI.saveNote(filename, data)
        return filename
      }
      return await window.electronAPI.createNote()
    },
    []
  )

  // 使用自动保存
  const { saveStatus, lastSavedAt, currentFilename, triggerSave } = useAutoSave({
    content,
    filename: noteId || null,
    onSave: handleSave,
    debounceMs: 2000,
    intervalMs: 30000,
  })

  // 加载已有笔记
  useEffect(() => {
    const loadNote = async () => {
      if (!noteId) {
        setIsLoading(false)
        return
      }

      try {
        const data = await window.electronAPI.readNote(noteId)
        setContent(data)
      } catch (err) {
        setError('加载笔记失败')
        console.error('Failed to load note:', err)
      } finally {
        setIsLoading(false)
      }
    }

    loadNote()
  }, [noteId])

  // 关闭编辑器
  const handleClose = async () => {
    // 保存未保存的内容
    if (saveStatus === 'unsaved') {
      await triggerSave()
    }
    window.electronAPI.closeWindow()
  }

  // 计算字数（中文字符 + 英文单词）
  const wordCount = content
    ? content.split(/\s+/).filter((w) => w.length > 0).length
    : 0

  if (isLoading) {
    return (
      <div className="flex flex-col h-screen bg-white">
        <EditorHeader
          filename={noteId || null}
          saveStatus="saved"
          onClose={handleClose}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-gray-500">加载中...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col h-screen bg-white">
        <EditorHeader filename={noteId || null} saveStatus="saved" onClose={handleClose} />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-red-500">{error}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-white" data-color-mode="light">
      <EditorHeader
        filename={currentFilename || noteId || null}
        saveStatus={saveStatus}
        onClose={handleClose}
      />
      <div className="flex-1 overflow-hidden">
        <MDEditor
          value={content}
          onChange={(value) => setContent(value || '')}
          height="100%"
          preview="edit"
          hideToolbar={false}
          enableScroll={true}
        />
      </div>
      <EditorFooter wordCount={wordCount} lastSavedAt={lastSavedAt} />
    </div>
  )
}

export default Editor
