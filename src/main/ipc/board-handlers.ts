import { ipcMain, IpcMainInvokeEvent } from 'electron'
import { boardService, fetchWeather, netFetch, type BoardConfig } from '../services/board-service.js'
import { XMLParser } from 'fast-xml-parser'

async function handleListBoards() {
  return boardService.listBoards()
}

async function handleCreateBoard(_event: IpcMainInvokeEvent, name: string, presetId?: string) {
  return boardService.createBoard(name, presetId)
}

async function handleReadBoardConfig(_event: IpcMainInvokeEvent, boardId: string) {
  return boardService.readBoardConfig(boardId)
}

async function handleSaveBoardConfig(_event: IpcMainInvokeEvent, boardId: string, config: BoardConfig) {
  await boardService.saveBoardConfig(boardId, config)
}

async function handleReadBoardFile(_event: IpcMainInvokeEvent, boardId: string, filename: string) {
  return boardService.readBoardFile(boardId, filename)
}

async function handleSaveBoardFile(_event: IpcMainInvokeEvent, boardId: string, filename: string, content: string) {
  await boardService.saveBoardFile(boardId, filename, content)
}

async function handleDeleteBoard(_event: IpcMainInvokeEvent, boardId: string) {
  await boardService.deleteBoard(boardId)
}

async function handleListBoardFiles(_event: IpcMainInvokeEvent, boardId: string) {
  return boardService.listBoardFiles(boardId)
}

function handleGetBoardsDirectory() {
  return boardService.getBoardsDirectory()
}

// ── Widget Data ──

async function handleReadWidgetData(_event: IpcMainInvokeEvent, boardId: string, dataFile: string) {
  return boardService.readWidgetData(boardId, dataFile)
}

async function handleSaveWidgetData(_event: IpcMainInvokeEvent, boardId: string, dataFile: string, data: unknown) {
  await boardService.saveWidgetData(boardId, dataFile, data)
}

async function handleAgentUpdateTasks(_event: IpcMainInvokeEvent, boardId: string, payload: {
  source: string
  updatedAt?: string
  tasks: Array<{ id?: string; title: string; status: string; detail?: string }>
}) {
  await boardService.agentUpdateTasks(boardId, payload)
}

function handleGetBoardPresets() {
  return boardService.getPresets()
}

async function handleEnsureDefaultBoard() {
  await boardService.ensureDefaultBoard()
}

async function handleFetchWeather(_event: IpcMainInvokeEvent, city: string) {
  return fetchWeather(city)
}

async function handleFetchRssFeed(_event: IpcMainInvokeEvent, url: string) {
  const xml = await netFetch(url)
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' })
  const parsed = parser.parse(xml)

  // 支持 RSS 2.0 和 Atom 格式
  let rawItems: unknown[] = []
  if (parsed.rss?.channel?.item) {
    rawItems = Array.isArray(parsed.rss.channel.item) ? parsed.rss.channel.item : [parsed.rss.channel.item]
  } else if (parsed.feed?.entry) {
    rawItems = Array.isArray(parsed.feed.entry) ? parsed.feed.entry : [parsed.feed.entry]
  }

  return rawItems.slice(0, 100).map((item: unknown) => {
    const it = item as Record<string, unknown>
    // RSS 2.0
    if (it.title !== undefined && it.link !== undefined) {
      return {
        title: String(it.title ?? ''),
        link: String(typeof it.link === 'object' && it.link !== null ? (it.link as Record<string, unknown>)['@_href'] ?? '' : it.link ?? ''),
        description: String(it.description ?? it.summary ?? it.content ?? '').replace(/<[^>]*>/g, '').slice(0, 300),
        pubDate: String(it.pubDate ?? it.published ?? it.updated ?? ''),
        category: typeof it.category === 'string' ? it.category : (Array.isArray(it.category) ? String(it.category[0]) : ''),
      }
    }
    return null
  }).filter(Boolean)
}

export function registerBoardHandlers(): void {
  ipcMain.handle('board:list', handleListBoards)
  ipcMain.handle('board:create', handleCreateBoard)
  ipcMain.handle('board:readConfig', handleReadBoardConfig)
  ipcMain.handle('board:saveConfig', handleSaveBoardConfig)
  ipcMain.handle('board:readFile', handleReadBoardFile)
  ipcMain.handle('board:saveFile', handleSaveBoardFile)
  ipcMain.handle('board:delete', handleDeleteBoard)
  ipcMain.handle('board:listFiles', handleListBoardFiles)
  ipcMain.handle('board:getDirectory', handleGetBoardsDirectory)

  // Widget data channels
  ipcMain.handle('board:widget:data:read', handleReadWidgetData)
  ipcMain.handle('board:widget:data:save', handleSaveWidgetData)
  ipcMain.handle('board:widget:tasks:agentUpdate', handleAgentUpdateTasks)
  ipcMain.handle('board:getPresets', handleGetBoardPresets)
  ipcMain.handle('board:ensureDefault', handleEnsureDefaultBoard)
  ipcMain.handle('weather:fetch', handleFetchWeather)
  ipcMain.handle('rss:fetch', handleFetchRssFeed)
}
