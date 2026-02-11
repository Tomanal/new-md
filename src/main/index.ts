import { app, BrowserWindow, screen, session } from 'electron'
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
  // 获取主显示器尺寸
  const primaryDisplay = screen.getPrimaryDisplay()
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize
  const { scaleFactor } = primaryDisplay

  console.log('Display info:', {
    screenWidth,
    screenHeight,
    scaleFactor,
    bounds: primaryDisplay.bounds
  })

  // 窗口尺寸
  const windowWidth = 1200
  const windowHeight = 800

  // 计算居中位置
  const centerX = Math.round((screenWidth - windowWidth) / 2)
  const centerY = Math.round((screenHeight - windowHeight) / 2)

  // 创建主窗口（看板）
  const mainWindow = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    x: centerX,
    y: centerY,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    show: false,
    alwaysOnTop: false,
    frame: true,
    transparent: false,
    resizable: true,
    minimizable: true,
    maximizable: true,
    title: 'NewMD - 智能看板笔记应用'
  })

  // 加载页面
  try {
    if (process.env.VITE_DEV_SERVER_URL) {
      console.log('Loading dev server URL:', process.env.VITE_DEV_SERVER_URL)
      await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    } else {
      console.log('Loading production build')
      await mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
    }
    console.log('Window content loaded successfully')
    // 加载完成后显示窗口
    mainWindow.show()
    mainWindow.focus()
    mainWindow.restore() // 确保不是最小化状态
    mainWindow.setAlwaysOnTop(true) // 临时置顶确保能看到
    setTimeout(() => mainWindow.setAlwaysOnTop(false), 1000) // 1秒后取消置顶
    console.log('Window shown, focused, restored')
    console.log('Window bounds:', mainWindow.getBounds())
    console.log('Window isVisible:', mainWindow.isVisible())
    console.log('Window isMinimized:', mainWindow.isMinimized())

    // 打开开发者工具帮助调试
    mainWindow.webContents.openDevTools()
  } catch (error) {
    console.error('Failed to load window content:', error)
    // 显示错误窗口
    mainWindow.loadURL(`data:text/html,<h1>Load Error</h1><pre>${error}</pre>`)
    mainWindow.show()
  }

  // 调试：监听加载失败
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription)
  })

  // 调试：监听加载完成
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('Window finished loading')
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

// 配置高DPI支持
app.commandLine.appendSwitch('high-dpi-support', '1')
app.commandLine.appendSwitch('force-device-scale-factor', '1')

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
