import { ipcMain, BrowserWindow } from 'electron'
import { registerNoteHandlers } from './note-handlers.js'

export function registerIpcHandlers() {
  // 测试通信
  ipcMain.handle('ping', async () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Received ping from renderer')
    }
    return 'pong'
  })

  // 窗口控制
  ipcMain.on('window:minimize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    window?.minimize()
  })

  ipcMain.on('window:maximize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (window?.isMaximized()) {
      window.unmaximize()
    } else {
      window?.maximize()
    }
  })

  ipcMain.on('window:close', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    window?.close()
  })

  // 注册笔记相关的 IPC 处理器
  registerNoteHandlers()

  if (process.env.NODE_ENV === 'development') {
    console.log('IPC handlers registered')
  }
}
