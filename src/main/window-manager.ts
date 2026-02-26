import { BrowserWindow, screen } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export class WindowManager {
  private mainWindow: BrowserWindow | null = null
  private editorWindows: Map<string, BrowserWindow> = new Map()

  setMainWindow(window: BrowserWindow) {
    this.mainWindow = window
  }

  getMainWindow(): BrowserWindow | null {
    return this.mainWindow
  }

  /**
   * 创建MD编辑器窗口
   */
  async createEditorWindow(noteId?: string): Promise<BrowserWindow> {
    const id = noteId || `note-${Date.now()}`

    // 如果窗口已存在，则聚焦
    if (this.editorWindows.has(id)) {
      const existingWindow = this.editorWindows.get(id)!
      existingWindow.focus()
      return existingWindow
    }

    // 获取主显示器尺寸
    const primaryDisplay = screen.getPrimaryDisplay()
    const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize

    // 计算新窗口位置（稍微偏移）
    const offset = this.editorWindows.size * 30
    const x = Math.min(100 + offset, screenWidth - 900)
    const y = Math.min(100 + offset, screenHeight - 700)

    const editorWindow = new BrowserWindow({
      width: 800,
      height: 600,
      x,
      y,
      webPreferences: {
        preload: path.join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      },
      show: false,
      title: noteId ? `编辑笔记 - ${noteId}` : '新建笔记',
      resizable: true,
      minimizable: true,
      maximizable: true
    })

    // 先注册监听器，再加载页面（避免竞态条件）
    editorWindow.on('ready-to-show', () => {
      editorWindow.show()
      editorWindow.focus()
    })

    // 窗口关闭时清理
    editorWindow.on('closed', () => {
      this.editorWindows.delete(id)
    })

    // 加载独立编辑器页面（无侧边栏）
    try {
      const encodedId = encodeURIComponent(id)
      if (process.env.VITE_DEV_SERVER_URL) {
        await editorWindow.loadURL(`${process.env.VITE_DEV_SERVER_URL}#/standalone/${encodedId}`)
      } else {
        await editorWindow.loadFile(
          path.join(__dirname, '../renderer/index.html'),
          { hash: `#/standalone/${encodedId}` }
        )
      }
    } catch (error) {
      console.error('Failed to load editor window:', error)
      editorWindow.close()
      throw error
    }

    this.editorWindows.set(id, editorWindow)
    return editorWindow
  }

  /**
   * 关闭编辑器窗口
   */
  closeEditorWindow(noteId: string) {
    const window = this.editorWindows.get(noteId)
    if (window && !window.isDestroyed()) {
      window.close()
    }
    this.editorWindows.delete(noteId)
  }

  /**
   * 设置窗口置顶状态
   */
  setAlwaysOnTop(alwaysOnTop: boolean) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.setAlwaysOnTop(alwaysOnTop)
    }
  }

  /**
   * 获取所有窗口
   */
  getAllWindows(): BrowserWindow[] {
    return [this.mainWindow, ...this.editorWindows.values()].filter(
      (w): w is BrowserWindow => w !== null && !w.isDestroyed()
    )
  }

  /**
   * 关闭所有窗口
   */
  closeAllWindows() {
    this.getAllWindows().forEach(window => {
      window.close()
    })
    this.mainWindow = null
    this.editorWindows.clear()
  }
}

// 导出单例
export const windowManager = new WindowManager()
