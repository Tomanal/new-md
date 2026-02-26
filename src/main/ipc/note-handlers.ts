import { ipcMain, IpcMainInvokeEvent, dialog, app } from 'electron'
import { noteService } from '../services/note-service.js'
import { windowManager } from '../window-manager.js'

async function handleCreateNote(): Promise<string> {
  const filename = await noteService.saveNote('')
  await windowManager.createEditorWindow(filename)

  if (process.env.NODE_ENV === 'development') {
    console.log('Created new note:', filename)
  }

  return filename
}

async function handleCreateDraftNote(): Promise<string> {
  const filename = await noteService.saveNote('')

  if (process.env.NODE_ENV === 'development') {
    console.log('Created draft note:', filename)
  }

  return filename
}

async function handleSaveNote(
  _event: IpcMainInvokeEvent,
  filename: string,
  content: string
): Promise<void> {
  await noteService.saveNote(content, filename)

  if (process.env.NODE_ENV === 'development') {
    console.log('Saved note:', filename)
  }
}

async function handleReadNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<string> {
  return noteService.readNote(filename)
}

async function handleListNotes(): Promise<import('../services/note-service.js').NoteInfo[]> {
  return noteService.listNotes()
}

async function handleCheckNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<boolean> {
  return noteService.noteExists(filename)
}

async function handleDeleteNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<void> {
  await noteService.deleteNote(filename)

  if (process.env.NODE_ENV === 'development') {
    console.log('Deleted note:', filename)
  }
}

async function handleRenameNote(
  _event: IpcMainInvokeEvent,
  oldFilename: string,
  newFilename: string
): Promise<void> {
  await noteService.renameNote(oldFilename, newFilename)

  if (process.env.NODE_ENV === 'development') {
    console.log('Renamed note:', oldFilename, '->', newFilename)
  }
}

async function handleOpenNote(
  _event: IpcMainInvokeEvent,
  filename: string
): Promise<void> {
  const exists = await noteService.noteExists(filename)
  if (!exists) {
    throw new Error(`Note not found: ${filename}`)
  }

  await windowManager.createEditorWindow(filename)

  if (process.env.NODE_ENV === 'development') {
    console.log('Opened note:', filename)
  }
}

function handleGetNotesDirectory(): string {
  return noteService.getNotesDirectory()
}

async function handleOpenFileDialog(): Promise<string | null> {
  const result = await dialog.showOpenDialog({
    title: '打开 Markdown 文件',
    defaultPath: app.getPath('documents'),
    filters: [{ name: 'Markdown 文件', extensions: ['md', 'markdown'] }],
    properties: ['openFile'],
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
}

async function handleReadExternalFile(
  _event: IpcMainInvokeEvent,
  absolutePath: string
): Promise<string> {
  return noteService.readFileAtPath(absolutePath)
}

async function handleSaveExternalFile(
  _event: IpcMainInvokeEvent,
  absolutePath: string,
  content: string
): Promise<void> {
  await noteService.saveFileAtPath(absolutePath, content)
}

async function handleOpenExternalFile(
  _event: IpcMainInvokeEvent,
  absolutePath: string
): Promise<void> {
  await windowManager.createEditorWindow(`ext:${absolutePath}`)
}

export function registerNoteHandlers(): void {
  ipcMain.handle('note:create', handleCreateNote)
  ipcMain.handle('note:createDraft', handleCreateDraftNote)
  ipcMain.handle('note:save', handleSaveNote)
  ipcMain.handle('note:read', handleReadNote)
  ipcMain.handle('note:list', handleListNotes)
  ipcMain.handle('note:exists', handleCheckNote)
  ipcMain.handle('note:delete', handleDeleteNote)
  ipcMain.handle('note:rename', handleRenameNote)
  ipcMain.handle('note:open', handleOpenNote)
  ipcMain.handle('note:getDirectory', handleGetNotesDirectory)
  ipcMain.handle('file:openDialog', handleOpenFileDialog)
  ipcMain.handle('file:readExternal', handleReadExternalFile)
  ipcMain.handle('file:saveExternal', handleSaveExternalFile)
  ipcMain.handle('file:openExternal', handleOpenExternalFile)

  if (process.env.NODE_ENV === 'development') {
    console.log('Note IPC handlers registered')
  }
}
