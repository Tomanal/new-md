import { contextBridge, ipcRenderer } from 'electron'

// 定义暴露给渲染进程的API
const electronAPI = {
  // 基础通信测试
  ping: () => ipcRenderer.invoke('ping'),

  // 窗口控制
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),

  // 主题相关
  onThemeChanged: (callback: (isDark: boolean) => void) => {
    ipcRenderer.on('theme-changed', (_event, isDark) => callback(isDark))
  },
}

// 暴露API到渲染进程
contextBridge.exposeInMainWorld('electronAPI', electronAPI)

// 类型定义（用于TypeScript）
export type ElectronAPI = typeof electronAPI
