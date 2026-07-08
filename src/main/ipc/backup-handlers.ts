import { ipcMain, BrowserWindow } from 'electron'
import { getBackupStats, exportBackup, importBackup } from '../services/backup-service.js'

/** 解析用于承载对话框的窗口：优先取当前聚焦窗口，否则取第一个已存在窗口 */
function resolveWindow(): BrowserWindow | undefined {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
}

export function registerBackupHandlers(): void {
  // 统计当前数据规模（看板/笔记/文档数量、总字节数、上次备份时间）
  ipcMain.handle('backup:stats', async () => {
    return getBackupStats()
  })

  // 导出：弹出保存对话框，将数据打包为单个 zip 备份文件
  ipcMain.handle('backup:export', async () => {
    return exportBackup(resolveWindow())
  })

  // 恢复：弹出打开对话框选择 zip 备份文件，恢复前自动留底当前数据
  ipcMain.handle('backup:import', async () => {
    return importBackup(resolveWindow())
  })
}
