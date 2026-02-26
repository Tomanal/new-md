import path from 'node:path'
import { app } from 'electron'
import { existsSync } from 'fs'

/**
 * 获取应用数据的根目录
 *
 * 便携模式（portable）：使用 exe 同级目录下的 NewMD-Data/
 *   - electron-builder portable exe 会设置 PORTABLE_EXECUTABLE_DIR
 *   - 也支持 win-unpacked 目录放 .portable 标记文件
 * 开发模式：使用项目 cwd
 * 安装模式：使用 ~/Documents/NewMD/
 */
function resolveBaseDir(): string {
  const isDev = !app.isPackaged

  if (isDev) {
    return process.cwd()
  }

  // 1. electron-builder 便携版：自动设置 PORTABLE_EXECUTABLE_DIR
  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR
  if (portableDir) {
    return path.join(portableDir, 'NewMD-Data')
  }

  // 2. win-unpacked 方式运行：检查 exe 同级目录的 .portable 标记
  const exeDir = path.dirname(app.getPath('exe'))
  const portableDataDir = path.join(exeDir, 'NewMD-Data')
  const portableMarker = path.join(exeDir, '.portable')

  if (existsSync(portableMarker) || existsSync(portableDataDir)) {
    return portableDataDir
  }

  // 3. 默认安装模式：使用 Documents/NewMD
  return path.join(app.getPath('documents'), 'NewMD')
}

let _baseDir: string | null = null

export function getBaseDir(): string {
  if (!_baseDir) {
    _baseDir = resolveBaseDir()
  }
  return _baseDir
}

export function getNotesDir(): string {
  const isDev = !app.isPackaged
  if (isDev) {
    return path.join(getBaseDir(), 'markdown-files')
  }
  return path.join(getBaseDir(), 'notes')
}

export function getBoardsDir(): string {
  return path.join(getBaseDir(), 'boards')
}

export function getDocsDir(): string {
  return path.join(getBaseDir(), 'docs')
}

export function getSettingsPath(): string {
  return path.join(getBaseDir(), 'settings.json')
}
