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
    const handler = (_event: Electron.IpcRendererEvent, isDark: boolean) => callback(isDark)
    ipcRenderer.on('theme-changed', handler)
    // 返回清理函数
    return () => {
      ipcRenderer.removeListener('theme-changed', handler)
    }
  },

  // 笔记相关
  createNote: () => ipcRenderer.invoke('note:create'),
  saveNote: (filename: string, content: string) => ipcRenderer.invoke('note:save', filename, content),
  readNote: (filename: string) => ipcRenderer.invoke('note:read', filename),
  listNotes: () => ipcRenderer.invoke('note:list'),
  checkNoteExists: (filename: string) => ipcRenderer.invoke('note:exists', filename),
  deleteNote: (filename: string) => ipcRenderer.invoke('note:delete', filename),
  openNote: (filename: string) => ipcRenderer.invoke('note:open', filename),
}

// 暴露API到渲染进程
contextBridge.exposeInMainWorld('electronAPI', electronAPI)

// 类型定义（用于TypeScript）
export type ElectronAPI = typeof electronAPI
