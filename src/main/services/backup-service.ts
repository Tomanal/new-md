import { existsSync } from 'node:fs'
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { BrowserWindow, dialog } from 'electron'
import AdmZip from 'adm-zip'
import Store from 'electron-store'
import { getBaseDir, getBoardsDir, getDocsDir, getNotesDir, getSettingsPath } from './app-paths.js'

export interface BackupStats {
  boards: number
  notes: number
  docs: number
  totalBytes: number
  lastBackupAt: string | null
}

export interface BackupResult {
  ok: boolean
  canceled?: boolean
  path?: string
  bytes?: number
  error?: string
}

export interface RestoreResult {
  ok: boolean
  canceled?: boolean
  restored?: { boards: number; notes: number; docs: number }
  /** 恢复前自动留底快照的路径,供 UI 在需要时告知用户如何找回旧数据 */
  safetyBackupPath?: string
  error?: string
}

interface BackupStoreSchema {
  lastBackupAt?: string
}

// 与 src/main/index.ts 中的 Store 实例共用同一份 config.json（未指定 name 时使用默认文件名）
const store = new Store<BackupStoreSchema>()

// ─────────────────────────── 对外 API ───────────────────────────

/** 统计当前看板 / 笔记 / 文档数量与总字节数，供设置页展示 */
export async function getBackupStats(): Promise<BackupStats> {
  const boardsDir = getBoardsDir()
  const notesDir = getNotesDir()
  const docsDir = getDocsDir()
  const settingsPath = getSettingsPath()

  const [boards, notes, docs, boardsBytes, notesBytes, docsBytes, settingsBytes] = await Promise.all([
    countBoardDirs(boardsDir),
    countTopLevelMarkdown(notesDir),
    countMarkdownRecursive(docsDir),
    dirSizeRecursive(boardsDir),
    dirSizeRecursive(notesDir),
    dirSizeRecursive(docsDir),
    fileSizeOrZero(settingsPath),
  ])

  return {
    boards,
    notes,
    docs,
    totalBytes: boardsBytes + notesBytes + docsBytes + settingsBytes,
    lastBackupAt: store.get('lastBackupAt') ?? null,
  }
}

/** 弹出保存对话框，将 boards/notes/docs/settings.json 打包为单个 zip 归档 */
export async function exportBackup(win?: BrowserWindow | null): Promise<BackupResult> {
  try {
    const defaultFileName = `NewMD-Backup-${formatDateStamp(new Date())}.zip`
    const dialogOptions: Electron.SaveDialogOptions = {
      title: '导出数据备份',
      defaultPath: defaultFileName,
      filters: [{ name: 'Zip 压缩包', extensions: ['zip'] }],
    }
    const result = win
      ? await dialog.showSaveDialog(win, dialogOptions)
      : await dialog.showSaveDialog(dialogOptions)

    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true }
    }

    const bytes = await buildBackupZip(result.filePath)
    store.set('lastBackupAt', new Date().toISOString())

    return { ok: true, path: result.filePath, bytes }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
}

/**
 * 弹出打开对话框选择 zip 备份文件并恢复。
 * 恢复前会先将当前数据自动打包备份到系统临时目录，防止误操作导致数据无法找回。
 */
export async function importBackup(win?: BrowserWindow | null): Promise<RestoreResult> {
  try {
    const dialogOptions: Electron.OpenDialogOptions = {
      title: '选择要恢复的备份文件',
      properties: ['openFile'],
      filters: [{ name: 'Zip 压缩包', extensions: ['zip'] }],
    }
    const result = win
      ? await dialog.showOpenDialog(win, dialogOptions)
      : await dialog.showOpenDialog(dialogOptions)

    if (result.canceled || result.filePaths.length === 0) {
      return { ok: false, canceled: true }
    }

    const zipPath = result.filePaths[0]

    // 恢复前留底：把当前数据打包到系统临时目录，防止误覆盖后无法找回。
    // 若留底失败则中止本次恢复，避免在没有安全网的情况下覆盖用户数据。
    const safetyBackupPath = await createSafetyBackup()

    const zip = new AdmZip(zipPath)
    const entries = zip.getEntries()

    const boardsDir = getBoardsDir()
    const notesDir = getNotesDir()
    const docsDir = getDocsDir()
    const settingsDir = getBaseDir()

    for (const entry of entries) {
      const entryName = entry.entryName.replace(/\\/g, '/')
      if (isUnsafeEntryName(entryName)) {
        console.warn('[backup] Skipping unsafe zip entry:', entryName)
        continue
      }

      let destRoot: string
      let relative: string

      if (entryName === 'settings.json') {
        destRoot = settingsDir
        relative = 'settings.json'
      } else if (entryName.startsWith('boards/')) {
        destRoot = boardsDir
        relative = entryName.slice('boards/'.length)
      } else if (entryName.startsWith('notes/')) {
        destRoot = notesDir
        relative = entryName.slice('notes/'.length)
      } else if (entryName.startsWith('docs/')) {
        destRoot = docsDir
        relative = entryName.slice('docs/'.length)
      } else {
        // 未知的顶层条目，忽略
        continue
      }

      if (!relative) continue

      const destPath = path.join(destRoot, relative)
      // 二次防护：确保解压后的真实路径仍在目标目录内（防路径穿越 / zip slip）
      if (!isPathInside(destPath, destRoot)) {
        console.warn('[backup] Skipping entry escaping target directory:', entryName)
        continue
      }

      // 目录条目也要恢复：否则备份里的空目录(如空的文档分类)会丢失
      if (entry.isDirectory) {
        await mkdir(destPath, { recursive: true })
        continue
      }

      await mkdir(path.dirname(destPath), { recursive: true })
      await writeFile(destPath, entry.getData())
    }

    const restored = {
      boards: await countBoardDirs(boardsDir),
      notes: await countTopLevelMarkdown(notesDir),
      docs: await countMarkdownRecursive(docsDir),
    }

    return { ok: true, restored, safetyBackupPath }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
}

// ─────────────────────────── 内部工具 ───────────────────────────

/** 生成 YYYY-MM-DD 格式的本地日期戳，用于默认导出文件名 */
function formatDateStamp(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 将 boards/、notes/、docs/、settings.json 打包写入 targetPath，返回文件字节数 */
async function buildBackupZip(targetPath: string): Promise<number> {
  const zip = new AdmZip()
  const boardsDir = getBoardsDir()
  const notesDir = getNotesDir()
  const docsDir = getDocsDir()
  const settingsPath = getSettingsPath()

  // 目录可能尚不存在（例如从未创建过笔记/文档），需容错跳过
  if (existsSync(boardsDir)) zip.addLocalFolder(boardsDir, 'boards')
  if (existsSync(notesDir)) zip.addLocalFolder(notesDir, 'notes')
  if (existsSync(docsDir)) zip.addLocalFolder(docsDir, 'docs')
  if (existsSync(settingsPath)) zip.addLocalFile(settingsPath)

  await mkdir(path.dirname(targetPath), { recursive: true })
  await zip.writeZipPromise(targetPath)

  const stats = await stat(targetPath)
  return stats.size
}

/** 恢复前的安全留底：打包当前数据到系统临时目录。失败时抛出以中止恢复流程 */
async function createSafetyBackup(): Promise<string> {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const target = path.join(os.tmpdir(), `NewMD-PreRestore-Backup-${stamp}.zip`)
  await buildBackupZip(target)
  console.log('[backup] Pre-restore safety snapshot saved at', target)
  return target
}

/** 判断 zip 条目名是否存在路径穿越风险（"..", 绝对路径, Windows 盘符路径） */
function isUnsafeEntryName(entryName: string): boolean {
  if (!entryName) return true
  if (entryName.startsWith('/') || entryName.startsWith('\\')) return true
  if (/^[a-zA-Z]:[\\/]/.test(entryName)) return true
  return entryName.split('/').includes('..')
}

/** 确认 child 路径解析后仍位于 parent 目录内部 */
function isPathInside(child: string, parent: string): boolean {
  const resolvedChild = path.resolve(child)
  const resolvedParent = path.resolve(parent)
  return resolvedChild === resolvedParent || resolvedChild.startsWith(resolvedParent + path.sep)
}

/** 统计 boardsDir 下的看板目录数量，目录不存在时返回 0 */
async function countBoardDirs(boardsDir: string): Promise<number> {
  try {
    const entries = await readdir(boardsDir, { withFileTypes: true })
    return entries.filter((entry) => entry.isDirectory()).length
  } catch {
    return 0
  }
}

/** 统计目录下顶层 .md 文件数量（用于笔记，不递归），目录不存在时返回 0 */
async function countTopLevelMarkdown(dir: string): Promise<number> {
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    return entries.filter((entry) => entry.isFile() && entry.name.endsWith('.md')).length
  } catch {
    return 0
  }
}

/** 递归统计目录下 .md 文件数量（用于文档，跳过 assets 资源目录），目录不存在时返回 0 */
async function countMarkdownRecursive(dir: string): Promise<number> {
  let count = 0
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.name === 'assets') continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        count += await countMarkdownRecursive(full)
      } else if (entry.name.endsWith('.md')) {
        count += 1
      }
    }
  } catch {
    // 目录不存在或不可读，视为 0
  }
  return count
}

/** 递归统计目录总字节数，目录不存在时返回 0 */
async function dirSizeRecursive(dir: string): Promise<number> {
  let total = 0
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        total += await dirSizeRecursive(full)
      } else if (entry.isFile()) {
        total += await fileSizeOrZero(full)
      }
    }
  } catch {
    // 目录不存在或不可读，视为 0
  }
  return total
}

/** 返回单个文件的字节数，文件不存在或不可读时返回 0 */
async function fileSizeOrZero(filePath: string): Promise<number> {
  try {
    const stats = await stat(filePath)
    return stats.size
  } catch {
    return 0
  }
}
