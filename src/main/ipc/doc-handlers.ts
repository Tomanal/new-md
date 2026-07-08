import { ipcMain, IpcMainInvokeEvent } from 'electron'
import { docService, type LLMConfig } from '../services/doc-service.js'
import { rssAgent } from '../services/rss-agent.js'

export function registerDocHandlers() {
  ipcMain.handle('doc:list', async () => {
    return docService.listDocs()
  })

  ipcMain.handle('doc:listCategories', async () => {
    return docService.listCategories()
  })

  ipcMain.handle('doc:createCategory', async (_event: IpcMainInvokeEvent, name: string) => {
    await docService.createCategory(name)
  })

  ipcMain.handle('doc:read', async (_event: IpcMainInvokeEvent, relativePath: string) => {
    return docService.readDoc(relativePath)
  })

  ipcMain.handle('doc:save', async (_event: IpcMainInvokeEvent, relativePath: string, content: string) => {
    await docService.saveDoc(relativePath, content)
  })

  ipcMain.handle('doc:delete', async (_event: IpcMainInvokeEvent, relativePath: string) => {
    await docService.deleteDoc(relativePath)
  })

  ipcMain.handle('doc:getDirectory', async () => {
    return docService.getDocsDirectory()
  })

  ipcMain.handle('doc:organize', async (_event: IpcMainInvokeEvent, title: string, content: string, category?: string) => {
    return docService.organizeContent(title, content, category)
  })

  ipcMain.handle('doc:archiveArticle', async (_event: IpcMainInvokeEvent, payload: {
    title: string
    url: string
    text: string
    images: string[]
  }) => {
    return docService.archiveArticle(payload)
  })

  ipcMain.handle('llm:getConfig', async () => {
    return docService.readLLMConfig()
  })

  ipcMain.handle('llm:saveConfig', async (_event: IpcMainInvokeEvent, config: LLMConfig) => {
    await docService.saveLLMConfig(config)
  })

  // RSS 智能体
  ipcMain.handle('rssAgent:getStatus', () => {
    return rssAgent.getStatus()
  })

  ipcMain.handle('rssAgent:runNow', async () => {
    // rssAgent.runOnce() 返回 { total, selected, saved, errors }，
    // 映射到渲染层契约 { archived, skipped, errors } 以正确显示反馈
    const r = await rssAgent.runOnce()
    return { archived: r.saved, skipped: Math.max(0, r.total - r.saved), errors: r.errors }
  })

  ipcMain.handle('rssAgent:setEnabled', (_event: IpcMainInvokeEvent, enabled: boolean) => {
    rssAgent.setEnabled(enabled)
  })
}
