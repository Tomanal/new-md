import { app, BrowserWindow, ipcMain, nativeTheme, net, protocol, screen, session } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Store from 'electron-store'
import { windowManager } from './window-manager.js'
import { registerIpcHandlers } from './ipc/handlers.js'
import { fileWatcherService } from './services/file-watcher.js'
import { boardService } from './services/board-service.js'
import { startApiServer, stopApiServer } from './services/api-server.js'
import { createTray, destroyTray } from './services/tray-service.js'
import { getBaseDir, getDocsDir } from './services/app-paths.js'
import { rssAgent } from './services/rss-agent.js'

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
    width: 1400,
    height: 900,
    x: centerX,
    y: centerY,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true
    },
    show: false,
    // 冷启动即按上次主题着色，避免深色模式下的白色闪屏。
    // 首次安装(store 无值)时回退到系统主题偏好,与渲染层的 "跟随系统" 默认一致;
    // 深色底色 = slate-950 (#020617),与 AppLayout 画布及 index.css --app-bg 对齐。
    backgroundColor:
      (store.has('isDarkMode') ? store.get('isDarkMode') : nativeTheme.shouldUseDarkColors) ? '#020617' : '#fafafa',
    frame: false, // 使用自定义标题栏，移除系统边框
    transparent: false,
    resizable: true,
    minimizable: true,
    maximizable: true,
    title: 'NewMD'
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

    // 开发模式下打开开发者工具
    if (process.env.VITE_DEV_SERVER_URL) {
      mainWindow.webContents.openDevTools()
    }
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

// 配置高DPI支持（让 Electron 自动适配 Windows 显示缩放）
app.commandLine.appendSwitch('high-dpi-support', '1')

// 单实例锁定
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  // 第二个实例启动时，提取 .md 文件路径并在已有实例中打开
  app.on('second-instance', (_event, argv) => {
    const mdFile = argv.find(arg => arg.endsWith('.md') && !arg.startsWith('-'))
    if (mdFile) {
      const absolutePath = path.resolve(mdFile)
      windowManager.createEditorWindow(`ext:${absolutePath}`)
    }
    // 聚焦主窗口
    const mainWindow = windowManager.getMainWindow()
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}

// 应用准备就绪
app.whenReady().then(async () => {
  // 注册自定义协议：docs-asset:// 用于在渲染器中安全访问文档资源（图片等）
  protocol.handle('docs-asset', (request) => {
    const relativePath = decodeURIComponent(request.url.replace('docs-asset://', ''))
    const filePath = path.join(getDocsDir(), relativePath)
    // 安全检查：确保路径在 docs 目录内
    if (!path.resolve(filePath).startsWith(path.resolve(getDocsDir()))) {
      return new Response('Forbidden', { status: 403 })
    }
    return net.fetch('file:///' + filePath.replace(/\\/g, '/'))
  })

  // 配置 CSP (Content Security Policy) - 只对应用自身页面生效
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    // 不对 webview 加载的外部页面施加 CSP
    const isAppPage = details.url.startsWith('http://localhost:') || details.url.startsWith('file://')
    if (isAppPage) {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self'; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
            "style-src 'self' 'unsafe-inline'; " +
            "img-src 'self' data: https: file: docs-asset:; " +
            "connect-src 'self' ws: wss: http://localhost:* ws://localhost:*; " +
            "frame-src *"
          ]
        }
      })
    } else {
      callback({ responseHeaders: details.responseHeaders })
    }
  })

  // 注册IPC处理器
  registerIpcHandlers()

  // 渲染进程切换主题时持久化，供下次冷启动着色；并广播给其它窗口(如独立编辑器窗口)实时同步
  ipcMain.on('theme:setNative', (event, isDark: boolean) => {
    store.set('isDarkMode', !!isDark)
    for (const w of BrowserWindow.getAllWindows()) {
      if (w.webContents !== event.sender && !w.webContents.isDestroyed()) {
        w.webContents.send('theme-changed', !!isDark)
      }
    }
  })

  // 启动文件监听
  const baseDir = getBaseDir()
  fileWatcherService.start(baseDir)

  // 确保默认看板存在
  await boardService.ensureDefaultBoard()

  // 启动本地 API 服务器（供 LLM 访问）
  await startApiServer()

  // 启动 RSS 自动整理智能体
  await rssAgent.loadState()
  rssAgent.start()

  // 创建主窗口
  const mainWindow = await createWindow()
  windowManager.setMainWindow(mainWindow)

  // 创建系统托盘
  createTray()

  // 检查启动参数中是否有 .md 文件（文件关联双击打开）
  const mdFileArg = process.argv.find(arg => arg.endsWith('.md') && !arg.startsWith('-'))
  if (mdFileArg) {
    const absolutePath = path.resolve(mdFileArg)
    windowManager.createEditorWindow(`ext:${absolutePath}`)
  }

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const mainWindow = await createWindow()
      windowManager.setMainWindow(mainWindow)
    }
  })
})

// 所有窗口关闭时退出
app.on('window-all-closed', () => {
  void fileWatcherService.stop()
  void stopApiServer()
  rssAgent.stop()
  destroyTray()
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
