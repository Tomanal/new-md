import { useRef, useEffect, useState, useCallback } from 'react'
import { Crepe } from '@milkdown/crepe'
import { Milkdown, MilkdownProvider, useEditor } from '@milkdown/react'
import { replaceAll, callCommand } from '@milkdown/utils'
import { toggleStrongCommand, toggleEmphasisCommand, createCodeBlockCommand } from '@milkdown/preset-commonmark'
import { toggleStrikethroughCommand, insertTableCommand } from '@milkdown/preset-gfm'
import '@milkdown/crepe/theme/nord.css'
import '../styles/milkdown-minimal.css'

interface MilkdownEditorProps {
  value: string
  onChange: (markdown: string) => void
  className?: string
}

interface ContextMenuState {
  visible: boolean
  x: number
  y: number
  hasSelection: boolean
}

function MilkdownEditorInner({ value, onChange, className }: MilkdownEditorProps) {
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const initialValueRef = useRef(value)
  const isReadyRef = useRef(false)
  const isUpdatingRef = useRef(false)
  const editorContentRef = useRef(value)
  const containerRef = useRef<HTMLDivElement>(null)

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false, x: 0, y: 0, hasSelection: false
  })

  const { get, loading } = useEditor((root) => {
    try {
      const crepe = new Crepe({
        root,
        defaultValue: initialValueRef.current,
        featureConfigs: {
          [Crepe.Feature.CodeMirror]: {
            searchPlaceholder: '搜索语言...',
            noResultText: '无匹配结果',
            copyText: '复制',
          },
        },
      })

      crepe.on((api) => {
        api
          .mounted(() => {
            isReadyRef.current = true
          })
          .markdownUpdated((_ctx, markdown, prevMarkdown) => {
            editorContentRef.current = markdown
            if (!isUpdatingRef.current && markdown !== prevMarkdown) {
              onChangeRef.current(markdown)
            }
          })
      })

      return crepe
    } catch (error) {
      console.error('Error creating Milkdown editor:', error)
      throw error
    }
  }, [])

  // 外部内容变化时同步
  const prevValueRef = useRef(value)
  useEffect(() => {
    if (!isReadyRef.current || isUpdatingRef.current) return
    const shouldUpdate = value !== prevValueRef.current && value !== editorContentRef.current
    if (shouldUpdate) {
      prevValueRef.current = value
      const editor = get()
      if (editor) {
        try {
          isUpdatingRef.current = true
          editor.action(replaceAll(value))
          editorContentRef.current = value
          setTimeout(() => { isUpdatingRef.current = false }, 100)
        } catch (err) {
          console.error('Failed to update editor content:', err)
          isUpdatingRef.current = false
        }
      }
    }
  }, [value, get])

  const closeMenu = useCallback(() => {
    setContextMenu(prev => ({ ...prev, visible: false }))
  }, [])

  useEffect(() => {
    if (!contextMenu.visible) return
    const handler = () => closeMenu()
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', handler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', handler)
    }
  }, [contextMenu.visible, closeMenu])

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const selection = window.getSelection()
    const hasSelection = !!(selection && selection.toString().trim().length > 0)
    // 计算菜单位置，防止超出屏幕
    const menuWidth = 200
    const menuHeight = 400
    const x = e.clientX + menuWidth > window.innerWidth ? e.clientX - menuWidth : e.clientX
    const y = e.clientY + menuHeight > window.innerHeight ? e.clientY - menuHeight : e.clientY
    setContextMenu({ visible: true, x, y, hasSelection })
  }, [])

  // 格式化命令（通过 Milkdown API）
  const applyFormat = useCallback((command: Parameters<typeof callCommand>[0]) => {
    const editor = get()
    if (editor) {
      editor.action(callCommand(command))
    }
    closeMenu()
  }, [get, closeMenu])

  // 编辑命令
  const execCopy = useCallback(() => { document.execCommand('copy'); closeMenu() }, [closeMenu])
  const execCut = useCallback(() => { document.execCommand('cut'); closeMenu() }, [closeMenu])
  const execPaste = useCallback(async () => {
    closeMenu()
    try {
      const text = await navigator.clipboard.readText()
      document.execCommand('insertText', false, text)
    } catch { document.execCommand('paste') }
  }, [closeMenu])
  const execSelectAll = useCallback(() => {
    const pm = containerRef.current?.querySelector('.ProseMirror') as HTMLElement
    if (pm) {
      const range = document.createRange()
      range.selectNodeContents(pm)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
    }
    closeMenu()
  }, [closeMenu])

  return (
    <div
      ref={containerRef}
      className={`milkdown-container ${className || ''}`}
      onContextMenu={handleContextMenu}
    >
      {loading && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
          编辑器加载中...
        </div>
      )}
      <div style={{ display: loading ? 'none' : 'contents' }}>
        <Milkdown />
      </div>

      {contextMenu.visible && (
        <div
          className="editor-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onMouseDown={e => e.stopPropagation()}
        >
          {/* 格式化 */}
          <MenuItem
            label="加粗"
            shortcut="Ctrl+B"
            disabled={!contextMenu.hasSelection}
            onClick={() => applyFormat(toggleStrongCommand.key)}
          />
          <MenuItem
            label="斜体"
            shortcut="Ctrl+I"
            disabled={!contextMenu.hasSelection}
            onClick={() => applyFormat(toggleEmphasisCommand.key)}
          />
          <MenuItem
            label="删除线"
            shortcut=""
            disabled={!contextMenu.hasSelection}
            onClick={() => applyFormat(toggleStrikethroughCommand.key)}
          />
          <MenuItem
            label="下划线"
            shortcut="Ctrl+U"
            disabled={!contextMenu.hasSelection}
            onClick={() => { document.execCommand('underline'); closeMenu() }}
          />
          <MenuItem
            label="清除格式"
            shortcut=""
            disabled={!contextMenu.hasSelection}
            onClick={() => { document.execCommand('removeFormat'); closeMenu() }}
          />
          <div className="editor-context-menu-separator" />
          {/* 编辑 */}
          <MenuItem label="复制" shortcut="Ctrl+C" disabled={!contextMenu.hasSelection} onClick={execCopy} />
          <MenuItem label="剪切" shortcut="Ctrl+X" disabled={!contextMenu.hasSelection} onClick={execCut} />
          <MenuItem label="粘贴" shortcut="Ctrl+V" onClick={execPaste} />
          <MenuItem label="全选" shortcut="Ctrl+A" onClick={execSelectAll} />
          <div className="editor-context-menu-separator" />
          {/* 插入块 */}
          <MenuItem
            label="插入代码块"
            shortcut=""
            onClick={() => applyFormat(createCodeBlockCommand.key)}
          />
          <MenuItem
            label="插入表格"
            shortcut=""
            onClick={() => applyFormat(insertTableCommand.key)}
          />
        </div>
      )}
    </div>
  )
}

function MenuItem({
  label,
  shortcut,
  disabled = false,
  onClick
}: {
  label: string
  shortcut: string
  disabled?: boolean
  onClick?: () => void
}) {
  return (
    <div
      className={`editor-context-menu-item ${disabled ? 'disabled' : ''}`}
      onClick={disabled ? undefined : onClick}
    >
      <span>{label}</span>
      {shortcut && <span className="editor-context-menu-shortcut">{shortcut}</span>}
    </div>
  )
}

export default function MilkdownEditor(props: MilkdownEditorProps) {
  return (
    <MilkdownProvider>
      <MilkdownEditorInner {...props} />
    </MilkdownProvider>
  )
}
