import { readFile, writeFile, mkdir, readdir, stat, access, unlink } from 'fs/promises'
import path from 'node:path'
import { app } from 'electron'

export interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date
  size: number
}

export class NoteService {
  private notesDir: string

  constructor() {
    this.notesDir = path.join(app.getPath('userData'), 'notes')
  }

  private async ensureNotesDir(): Promise<void> {
    try {
      await mkdir(this.notesDir, { recursive: true })
    } catch (error) {
      console.error('Failed to create notes directory:', error)
      throw error
    }
  }

  generateFilename(): string {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hour = String(now.getHours()).padStart(2, '0')
    const minute = String(now.getMinutes()).padStart(2, '0')
    const second = String(now.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day}_${hour}-${minute}-${second}.md`
  }

  async saveNote(content: string, filename?: string): Promise<string> {
    await this.ensureNotesDir()
    const name = filename || this.generateFilename()
    const filepath = path.join(this.notesDir, name)

    // 验证文件名安全
    if (!this.isValidFilename(name)) {
      throw new Error('Invalid filename')
    }

    await writeFile(filepath, content, 'utf-8')
    return name
  }

  async readNote(filename: string): Promise<string> {
    if (!this.isValidFilename(filename)) {
      throw new Error('Invalid filename')
    }

    const filepath = path.join(this.notesDir, filename)

    // 验证文件在notes目录内
    const resolvedPath = path.resolve(filepath)
    const resolvedNotesDir = path.resolve(this.notesDir)
    if (!resolvedPath.startsWith(resolvedNotesDir)) {
      throw new Error('Access denied')
    }

    return readFile(filepath, 'utf-8')
  }

  async listNotes(): Promise<NoteInfo[]> {
    await this.ensureNotesDir()

    try {
      const files = await readdir(this.notesDir)
      const notes: NoteInfo[] = []

      for (const filename of files) {
        if (filename.endsWith('.md')) {
          try {
            const filepath = path.join(this.notesDir, filename)
            const stats = await stat(filepath)
            notes.push({
              filename,
              title: filename.replace('.md', ''),
              updatedAt: stats.mtime,
              size: stats.size,
            })
          } catch (error) {
            console.warn(`Failed to read note ${filename}:`, error)
          }
        }
      }

      return notes.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    } catch (error) {
      console.error('Failed to list notes:', error)
      return []
    }
  }

  async noteExists(filename: string): Promise<boolean> {
    if (!this.isValidFilename(filename)) {
      return false
    }

    try {
      const filepath = path.join(this.notesDir, filename)
      await access(filepath)
      return true
    } catch {
      return false
    }
  }

  async deleteNote(filename: string): Promise<void> {
    if (!this.isValidFilename(filename)) {
      throw new Error('Invalid filename')
    }

    const filepath = path.join(this.notesDir, filename)

    // 验证文件在notes目录内
    const resolvedPath = path.resolve(filepath)
    const resolvedNotesDir = path.resolve(this.notesDir)
    if (!resolvedPath.startsWith(resolvedNotesDir)) {
      throw new Error('Access denied')
    }

    await unlink(filepath)
  }

  private isValidFilename(filename: string): boolean {
    // 只允许字母、数字、下划线、连字符、点
    return /^[\w\-\.]+\.md$/.test(filename)
  }
}

// 导出单例
export const noteService = new NoteService()
