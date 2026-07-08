import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  ping: () => ipcRenderer.invoke('ping'),

  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  setWindowResizable: (resizable: boolean) => ipcRenderer.invoke('window:setResizable', resizable),
  isWindowResizable: () => ipcRenderer.invoke('window:isResizable'),
  setAlwaysOnTop: (alwaysOnTop: boolean) => ipcRenderer.invoke('window:setAlwaysOnTop', alwaysOnTop),

  onThemeChanged: (callback: (isDark: boolean) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, isDark: boolean) => callback(isDark)
    ipcRenderer.on('theme-changed', handler)
    return () => {
      ipcRenderer.removeListener('theme-changed', handler)
    }
  },
  setNativeTheme: (isDark: boolean) => ipcRenderer.send('theme:setNative', isDark),

  // Data backup / restore
  getBackupStats: () => ipcRenderer.invoke('backup:stats'),
  exportBackup: () => ipcRenderer.invoke('backup:export'),
  importBackup: () => ipcRenderer.invoke('backup:import'),

  // Note APIs
  createNote: () => ipcRenderer.invoke('note:create'),
  createDraftNote: () => ipcRenderer.invoke('note:createDraft'),
  saveNote: (filename: string, content: string) => ipcRenderer.invoke('note:save', filename, content),
  readNote: (filename: string) => ipcRenderer.invoke('note:read', filename),
  listNotes: () => ipcRenderer.invoke('note:list'),
  checkNoteExists: (filename: string) => ipcRenderer.invoke('note:exists', filename),
  deleteNote: (filename: string) => ipcRenderer.invoke('note:delete', filename),
  renameNote: (oldFilename: string, newFilename: string) => ipcRenderer.invoke('note:rename', oldFilename, newFilename),
  openNote: (filename: string) => ipcRenderer.invoke('note:open', filename),
  getNotesDirectory: () => ipcRenderer.invoke('note:getDirectory'),

  // External file APIs
  openFileDialog: (): Promise<string | null> => ipcRenderer.invoke('file:openDialog'),
  readExternalFile: (absolutePath: string): Promise<string> => ipcRenderer.invoke('file:readExternal', absolutePath),
  saveExternalFile: (absolutePath: string, content: string): Promise<void> => ipcRenderer.invoke('file:saveExternal', absolutePath, content),
  openExternalFile: (absolutePath: string): Promise<void> => ipcRenderer.invoke('file:openExternal', absolutePath),

  // Board APIs
  listBoards: () => ipcRenderer.invoke('board:list'),
  createBoard: (name: string, presetId?: string) => ipcRenderer.invoke('board:create', name, presetId),
  readBoardConfig: (boardId: string) => ipcRenderer.invoke('board:readConfig', boardId),
  saveBoardConfig: (boardId: string, config: unknown) => ipcRenderer.invoke('board:saveConfig', boardId, config),
  readBoardFile: (boardId: string, filename: string) => ipcRenderer.invoke('board:readFile', boardId, filename),
  saveBoardFile: (boardId: string, filename: string, content: string) => ipcRenderer.invoke('board:saveFile', boardId, filename, content),
  deleteBoard: (boardId: string) => ipcRenderer.invoke('board:delete', boardId),
  listBoardFiles: (boardId: string) => ipcRenderer.invoke('board:listFiles', boardId),
  getBoardsDirectory: () => ipcRenderer.invoke('board:getDirectory'),

  // Widget data APIs
  readWidgetData: (boardId: string, dataFile: string) => ipcRenderer.invoke('board:widget:data:read', boardId, dataFile),
  saveWidgetData: (boardId: string, dataFile: string, data: unknown) => ipcRenderer.invoke('board:widget:data:save', boardId, dataFile, data),
  agentUpdateTasks: (boardId: string, payload: unknown) => ipcRenderer.invoke('board:widget:tasks:agentUpdate', boardId, payload),
  getBoardPresets: () => ipcRenderer.invoke('board:getPresets'),
  ensureDefaultBoard: () => ipcRenderer.invoke('board:ensureDefault'),
  fetchWeather: (city: string) => ipcRenderer.invoke('weather:fetch', city),
  fetchRssFeed: (url: string) => ipcRenderer.invoke('rss:fetch', url),

  // Shell / Web
  openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
  fetchWebContent: (url: string) => ipcRenderer.invoke('web:fetchContent', url),

  // Doc APIs
  listDocs: () => ipcRenderer.invoke('doc:list'),
  listDocCategories: () => ipcRenderer.invoke('doc:listCategories'),
  createDocCategory: (name: string) => ipcRenderer.invoke('doc:createCategory', name),
  readDoc: (relativePath: string) => ipcRenderer.invoke('doc:read', relativePath),
  saveDoc: (relativePath: string, content: string) => ipcRenderer.invoke('doc:save', relativePath, content),
  deleteDoc: (relativePath: string) => ipcRenderer.invoke('doc:delete', relativePath),
  getDocsDirectory: () => ipcRenderer.invoke('doc:getDirectory'),
  organizeContent: (title: string, content: string, category?: string) => ipcRenderer.invoke('doc:organize', title, content, category),
  archiveArticle: (payload: { title: string; url: string; text: string; images: string[] }) => ipcRenderer.invoke('doc:archiveArticle', payload),

  // LLM config
  getLLMConfig: () => ipcRenderer.invoke('llm:getConfig'),
  saveLLMConfig: (config: unknown) => ipcRenderer.invoke('llm:saveConfig', config),

  // RSS Agent
  getRssAgentStatus: () => ipcRenderer.invoke('rssAgent:getStatus'),
  runRssAgentNow: () => ipcRenderer.invoke('rssAgent:runNow'),
  setRssAgentEnabled: (enabled: boolean) => ipcRenderer.invoke('rssAgent:setEnabled', enabled),

  // Docs updated (from main process)
  onDocsUpdated: (callback: () => void) => {
    const handler = () => callback()
    ipcRenderer.on('docs-updated', handler)
    return () => { ipcRenderer.removeListener('docs-updated', handler) }
  },

  // File watcher
  onFileChanged: (callback: (data: { filePath: string; event: string }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: { filePath: string; event: string }) => callback(data)
    ipcRenderer.on('file:changed', handler)
    return () => {
      ipcRenderer.removeListener('file:changed', handler)
    }
  },
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

export type ElectronAPI = typeof electronAPI
