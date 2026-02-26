import { access, mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'fs/promises'
import path from 'node:path'
import { getNotesDir } from './app-paths.js'

export interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date
  size: number
}

export class NoteService {
  private notesDir: string

  constructor() {
    this.notesDir = getNotesDir()
  }

  getNotesDirectory(): string {
    return this.notesDir
  }

  private async ensureNotesDir(): Promise<void> {
    await mkdir(this.notesDir, { recursive: true })
  }

  generateFilename(): string {
    // Generate filename like: 未命名-1234567890.md (Typora style)
    const timestamp = Date.now()
    return `未命名-${timestamp}.md`
  }

  private isValidFilename(filename: string): boolean {
    // Allow Chinese characters, letters, numbers, spaces, and common symbols
    // Must end with .md
    return filename.endsWith('.md') && !/[<>:"/\\|?*]/.test(filename)
  }

  private isPathInsideNotesDir(filepath: string): boolean {
    const resolvedPath = path.resolve(filepath)
    const resolvedNotesDir = path.resolve(this.notesDir)
    return resolvedPath.startsWith(`${resolvedNotesDir}${path.sep}`)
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

  private async ensureUniqueFilename(filename: string): Promise<string> {
    if (!(await this.noteExists(filename))) {
      return filename
    }

    const extension = path.extname(filename)
    const basename = path.basename(filename, extension)

    for (let index = 1; index <= 999; index += 1) {
      const candidate = `${basename}-${index}${extension}`
      if (!(await this.noteExists(candidate))) {
        return candidate
      }
    }

    throw new Error('Failed to generate unique filename')
  }

  async saveNote(content: string, filename?: string): Promise<string> {
    await this.ensureNotesDir()

    const name = filename
      ? filename
      : await this.ensureUniqueFilename(this.generateFilename())

    if (!this.isValidFilename(name)) {
      throw new Error('Invalid filename')
    }

    const filepath = path.join(this.notesDir, name)
    await writeFile(filepath, content, 'utf-8')

    return name
  }

  async readNote(filename: string): Promise<string> {
    if (!this.isValidFilename(filename)) {
      throw new Error('Invalid filename')
    }

    const filepath = path.join(this.notesDir, filename)
    if (!this.isPathInsideNotesDir(filepath)) {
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
        if (!filename.endsWith('.md')) {
          continue
        }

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

      return notes.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    } catch (error) {
      console.error('Failed to list notes:', error)
      return []
    }
  }

  async deleteNote(filename: string): Promise<void> {
    if (!this.isValidFilename(filename)) {
      throw new Error('Invalid filename')
    }

    const filepath = path.join(this.notesDir, filename)
    if (!this.isPathInsideNotesDir(filepath)) {
      throw new Error('Access denied')
    }

    await unlink(filepath)
  }

  async readFileAtPath(absolutePath: string): Promise<string> {
    if (!absolutePath.endsWith('.md') && !absolutePath.endsWith('.markdown')) {
      throw new Error('Only markdown files are allowed')
    }
    return readFile(absolutePath, 'utf-8')
  }

  async saveFileAtPath(absolutePath: string, content: string): Promise<void> {
    if (!absolutePath.endsWith('.md') && !absolutePath.endsWith('.markdown')) {
      throw new Error('Only markdown files are allowed')
    }
    await writeFile(absolutePath, content, 'utf-8')
  }

  async renameNote(oldFilename: string, newFilename: string): Promise<void> {
    // Validate both filenames
    if (!this.isValidFilename(oldFilename) || !this.isValidFilename(newFilename)) {
      throw new Error('Invalid filename')
    }

    const oldPath = path.join(this.notesDir, oldFilename)
    const newPath = path.join(this.notesDir, newFilename)

    // Security checks
    if (!this.isPathInsideNotesDir(oldPath) || !this.isPathInsideNotesDir(newPath)) {
      throw new Error('Access denied')
    }

    // Check if old file exists
    const exists = await this.noteExists(oldFilename)
    if (!exists) {
      throw new Error('Source file not found')
    }

    // Check if new filename already exists
    const newExists = await this.noteExists(newFilename)
    if (newExists) {
      throw new Error('A file with that name already exists')
    }

    // Perform the rename
    await rename(oldPath, newPath)
  }
}

export const noteService = new NoteService()
