import { ipcMain, IpcMainInvokeEvent } from 'electron'
import { noteService } from '../services/note-service.js'
import { windowManager } from '../window-manager.js'

async function handleCreateNote(): Promise<string> {
  try {
    const filename = await noteService.saveNote('')

    // 创建编辑器窗口
    await windowManager.createEditorWindow(filename)

    if (process.env.NODE_ENV === 'development') {
      console.log('Created new note:', filename)
    }
    return filename
  } catch (error) {
    console.error('Failed to create note:', error)
    throw error
  }
}

async function handleSaveNote(
  _event: IpcMainInvokeEvent,
  filename: string,
  content: string
): Promise<void> {
  try {
    await noteService.saveNote(content, filename)
    if (process.env.NODE_ENV === 'development') {
      console.log('Saved note:', filename)
    }
  } catch (error) {
    console.error('Failed to save note:', error)
    throw error
  }
}

async function handleReadNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<string> {
  try {
    return await noteService.readNote(filename)
  } catch (error) {
    console.error('Failed to read note:', error)
    throw error
  }
}

async function handleListNotes(): Promise<import('../services/note-service.js').NoteInfo[]> {
  try {
    return await noteService.listNotes()
  } catch (error) {
    console.error('Failed to list notes:', error)
    return []
  }
}

async function handleCheckNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<boolean> {
  try {
    return await noteService.noteExists(filename)
  } catch (error) {
    console.error('Failed to check note:', error)
    return false
  }
}

async function handleDeleteNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<void> {
  try {
    await noteService.deleteNote(filename)
    if (process.env.NODE_ENV === 'development') {
      console.log('Deleted note:', filename)
    }
  } catch (error) {
    console.error('Failed to delete note:', error)
    throw error
  }
}

async function handleOpenNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<void> {
  try {
    // 检查笔记是否存在
    const exists = await noteService.noteExists(filename)
    if (!exists) {
      throw new Error(`Note not found: ${filename}`)
    }

    // 创建编辑器窗口
    await windowManager.createEditorWindow(filename)

    if (process.env.NODE_ENV === 'development') {
      console.log('Opened note:', filename)
    }
  } catch (error) {
    console.error('Failed to open note:', error)
    throw error
  }
}

export function registerNoteHandlers(): void {
  ipcMain.handle('note:create', handleCreateNote)
  ipcMain.handle('note:save', handleSaveNote)
  ipcMain.handle('note:read', handleReadNote)
  ipcMain.handle('note:list', handleListNotes)
  ipcMain.handle('note:exists', handleCheckNote)
  ipcMain.handle('note:delete', handleDeleteNote)
  ipcMain.handle('note:open', handleOpenNote)

  if (process.env.NODE_ENV === 'development') {
    console.log('Note IPC handlers registered')
  }
}
