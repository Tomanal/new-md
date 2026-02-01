import { app, BrowserWindow, nativeTheme, screen, session } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Store from 'electron-store'
import { windowManager } from './window-manager.js'
import { registerIpcHandlers } from './ipc/handlers.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// 配置存储
const store = new Store<{
  windowBounds: { width: number; height: number; x?: number; y?: number }
  isDarkMode: boolean
}>()

async function createWindow() {
  // 获取保存的窗口状态或使用默认值
  const savedBounds = store.get('windowBounds')

  // 获取主显示器尺寸
  const primaryDisplay = screen.getPrimaryDisplay()
  const { width: screenWidth } = primaryDisplay.workAreaSize

  // 默认窗口尺寸 (靠右侧)
  const defaultBounds = {
    width: 400,
    height: 700,
    x: screenWidth - 420,
    y: 50
  }

  const bounds = savedBounds || defaultBounds

  // 创建主窗口（看板）
  const mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    show: false,
    alwaysOnTop: true,
    frame: false,
    transparent: false,
    resizable: true,
    minimizable: false,
    maximizable: false,
    titleBarStyle: 'hidden'
  })

  // 加载页面
  try {
    if (process.env.VITE_DEV_SERVER_URL) {
      await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    } else {
      await mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
    }
  } catch (error) {
    console.error('Failed to load window content:', error)
    // 可以在这里显示错误页面或重试
  }

  // 窗口显示后记录位置
  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
    // 根据系统设置主题
    const isDark = nativeTheme.shouldUseDarkColors
    mainWindow.webContents.send('theme-changed', isDark)
  })

  // 窗口关闭时保存状态
  mainWindow.on('close', () => {
    const bounds = mainWindow.getBounds()
    store.set('windowBounds', {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y
    })
  })

  return mainWindow
}

// 应用准备就绪
app.whenReady().then(async () => {
  // 配置 CSP (Content Security Policy)
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; " +
          "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
          "style-src 'self' 'unsafe-inline'; " +
          "img-src 'self' data: https:; " +
          "connect-src 'self' ws: wss: http://localhost:* ws://localhost:*"
        ]
      }
    })
  })

  // 注册IPC处理器
  registerIpcHandlers()

  // 创建主窗口
  const mainWindow = await createWindow()
  windowManager.setMainWindow(mainWindow)

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const mainWindow = await createWindow()
      windowManager.setMainWindow(mainWindow)
    }
  })
})

// 所有窗口关闭时退出
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// 安全管理：阻止新窗口创建
app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(() => {
    return { action: 'deny' }
  })
})
