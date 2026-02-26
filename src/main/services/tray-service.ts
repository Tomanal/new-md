import { Tray, Menu, app, nativeImage as NativeImage } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'fs'
import { windowManager } from '../window-manager.js'
import { noteService } from './note-service.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let tray: Tray | null = null

function getTrayIcon() {
  // Windows 用 ico，其他用 png
  const isWin = process.platform === 'win32'
  const iconFile = isWin ? 'icon.ico' : 'icon.png'

  const iconPaths = [
    // 开发环境：从 dist/main/services/ 回到项目根目录
    path.join(__dirname, '../../../resources', iconFile),
    path.join(__dirname, '../../resources', iconFile),
    path.join(process.cwd(), 'resources', iconFile),
    // 打包后的路径
    path.join(process.resourcesPath || '', 'resources', iconFile),
    // 也试 png
    path.join(process.cwd(), 'resources/icon.png'),
    path.join(__dirname, '../../../resources/icon.png')
  ]

  for (const iconPath of iconPaths) {
    if (existsSync(iconPath)) {
      console.log('Tray icon found at:', iconPath)
      const icon = NativeImage.createFromPath(iconPath)
      if (!icon.isEmpty()) {
        return icon.resize({ width: 16, height: 16 })
      }
      console.log('Tray icon was empty for:', iconPath)
    }
  }

  console.log('Tray icon not found in any path, using fallback. Tried:', iconPaths)

  // 回退：内联一个可见的彩色小图标
  return NativeImage.createFromBuffer(
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAQ0lEQVQ4T2NkYPj/n4EBFTAyMjIgcxgZGJC5DAwMDOhcZDYDukvQXYJuCLoLkF2C4gJ0l2C4AN0lGC7AcAm6S8gCAAALfRAR8OkYmAAAAABJRU5ErkJggg==',
      'base64'
    )
  ).resize({ width: 16, height: 16 })
}

export function createTray() {
  try {
    const icon = getTrayIcon()
    tray = new Tray(icon)
    tray.setToolTip('NewMD')
    console.log('Tray created successfully')

    const contextMenu = Menu.buildFromTemplate([
      {
        label: '新建笔记',
        click: async () => {
          try {
            const filename = await noteService.saveNote('')
            await windowManager.createEditorWindow(filename)
          } catch (err) {
            console.error('Failed to create note from tray:', err)
          }
        }
      },
      { type: 'separator' },
      {
        label: '显示主窗口',
        click: () => {
          const mainWindow = windowManager.getMainWindow()
          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore()
            mainWindow.show()
            mainWindow.focus()
          }
        }
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          app.quit()
        }
      }
    ])

    tray.setContextMenu(contextMenu)

    // 双击托盘图标显示主窗口
    tray.on('double-click', () => {
      const mainWindow = windowManager.getMainWindow()
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore()
        mainWindow.show()
        mainWindow.focus()
      }
    })
  } catch (err) {
    console.error('Failed to create tray:', err)
  }
}

export function destroyTray() {
  if (tray) {
    tray.destroy()
    tray = null
  }
}
