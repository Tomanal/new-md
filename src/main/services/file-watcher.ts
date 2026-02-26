import { watch, type FSWatcher } from 'chokidar'
import { BrowserWindow } from 'electron'
import path from 'node:path'

export interface FileChangedPayload {
  filePath: string
  event: 'add' | 'change' | 'unlink'
}

export class FileWatcherService {
  private watcher: FSWatcher | null = null
  private recentSaves = new Map<string, number>()

  start(directory: string): void {
    if (this.watcher) {
      return
    }

    this.watcher = watch(directory, {
      ignoreInitial: true,
      persistent: true,
      depth: 3,
      awaitWriteFinish: {
        stabilityThreshold: 300,
        pollInterval: 100,
      },
    })

    const notify = (event: 'add' | 'change' | 'unlink', filePath: string) => {
      const normalized = path.normalize(filePath)

      // Ignore events from our own saves (within 500ms)
      const lastSave = this.recentSaves.get(normalized)
      if (lastSave && Date.now() - lastSave < 500) {
        return
      }

      const payload: FileChangedPayload = { filePath: normalized, event }

      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) {
          win.webContents.send('file:changed', payload)
        }
      }
    }

    this.watcher
      .on('add', (fp) => notify('add', fp))
      .on('change', (fp) => notify('change', fp))
      .on('unlink', (fp) => notify('unlink', fp))
  }

  markSaved(filePath: string): void {
    this.recentSaves.set(path.normalize(filePath), Date.now())
  }

  async stop(): Promise<void> {
    if (this.watcher) {
      await this.watcher.close()
      this.watcher = null
    }
    this.recentSaves.clear()
  }
}

export const fileWatcherService = new FileWatcherService()
