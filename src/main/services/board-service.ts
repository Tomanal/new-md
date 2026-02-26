import { mkdir, readdir, readFile, stat, writeFile, rm } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'node:path'
import { net } from 'electron'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'
import { getBoardsDir } from './app-paths.js'

export interface WidgetConfig {
  id: string
  type: string
  title: string
  file: string | null
  dataFile: string
  position: { row: number; col: number }
  x: number
  y: number
  w: number
  h: number
  minW?: number
  minH?: number
}

export interface BoardConfig {
  name: string
  description?: string
  template?: string
  createdAt: string
  updatedAt: string
  layout: { columns: number }
  widgets: WidgetConfig[]
}

export interface BoardInfo {
  id: string
  name: string
  description?: string
  updatedAt: string
  widgetCount: number
}

export interface BoardPreset {
  id: string
  name: string
  description: string
  widgets: WidgetConfig[]
}

export class BoardService {
  private boardsDir: string

  constructor() {
    this.boardsDir = getBoardsDir()
  }

  getBoardsDirectory(): string {
    return this.boardsDir
  }

  private async ensureBoardsDir(): Promise<void> {
    await mkdir(this.boardsDir, { recursive: true })
  }

  private sanitizeName(name: string): string {
    return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').trim() || 'untitled'
  }

  private isValidBoardId(id: string): boolean {
    return /^[A-Za-z0-9_\u4e00-\u9fff\u3000-\u303f\uff00-\uffef -]+$/.test(id) && id.length > 0 && id.length <= 128
  }

  async listBoards(): Promise<BoardInfo[]> {
    await this.ensureBoardsDir()

    try {
      const entries = await readdir(this.boardsDir, { withFileTypes: true })
      const boards: BoardInfo[] = []

      for (const entry of entries) {
        if (!entry.isDirectory()) continue

        try {
          const configPath = path.join(this.boardsDir, entry.name, 'config.yaml')
          const raw = await readFile(configPath, 'utf-8')
          const config = parseYaml(raw) as BoardConfig
          const stats = await stat(configPath)

          boards.push({
            id: entry.name,
            name: config.name || entry.name,
            description: config.description,
            updatedAt: stats.mtime.toISOString(),
            widgetCount: config.widgets?.length || 0,
          })
        } catch {
          // Skip boards with invalid config
        }
      }

      return boards.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    } catch {
      return []
    }
  }

  async createBoard(name: string, presetId?: string): Promise<string> {
    await this.ensureBoardsDir()

    const id = this.sanitizeName(name)
    const boardDir = path.join(this.boardsDir, id)
    await mkdir(boardDir, { recursive: true })

    const preset = presetId ? BOARD_PRESETS.find(p => p.id === presetId) : undefined
    const widgets: WidgetConfig[] = preset ? preset.widgets : [
      { id: 'tasks-1', type: 'tasks', title: '任务视图', file: null, dataFile: 'tasks.json', position: { row: 0, col: 0 }, x: 0, y: 0, w: 6, h: 5, minW: 4, minH: 3 },
      { id: 'memo-1', type: 'memo', title: '备忘录', file: null, dataFile: 'memo.json', position: { row: 0, col: 1 }, x: 6, y: 0, w: 6, h: 5, minW: 3, minH: 3 },
    ]

    const config: BoardConfig = {
      name,
      template: presetId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      layout: { columns: 12 },
      widgets,
    }

    await writeFile(path.join(boardDir, 'config.yaml'), stringifyYaml(config), 'utf-8')

    // Initialize default data files for each widget
    for (const widget of widgets) {
      const dataPath = path.join(boardDir, widget.dataFile)
      if (!existsSync(dataPath)) {
        await writeFile(dataPath, JSON.stringify([], null, 2), 'utf-8')
      }
    }

    return id
  }

  async readBoardConfig(boardId: string): Promise<BoardConfig> {
    if (!this.isValidBoardId(boardId)) {
      throw new Error('Invalid board ID')
    }

    const configPath = path.join(this.boardsDir, boardId, 'config.yaml')
    const raw = await readFile(configPath, 'utf-8')
    return parseYaml(raw) as BoardConfig
  }

  async saveBoardConfig(boardId: string, config: BoardConfig): Promise<void> {
    if (!this.isValidBoardId(boardId)) {
      throw new Error('Invalid board ID')
    }

    config.updatedAt = new Date().toISOString()
    const configPath = path.join(this.boardsDir, boardId, 'config.yaml')
    await writeFile(configPath, stringifyYaml(config), 'utf-8')
  }

  async readBoardFile(boardId: string, filename: string): Promise<string> {
    if (!this.isValidBoardId(boardId)) {
      throw new Error('Invalid board ID')
    }

    const filepath = path.join(this.boardsDir, boardId, filename)
    const resolved = path.resolve(filepath)
    const boardDir = path.resolve(path.join(this.boardsDir, boardId))
    if (!resolved.startsWith(boardDir + path.sep)) {
      throw new Error('Access denied')
    }

    return readFile(filepath, 'utf-8')
  }

  async saveBoardFile(boardId: string, filename: string, content: string): Promise<void> {
    if (!this.isValidBoardId(boardId)) {
      throw new Error('Invalid board ID')
    }

    const filepath = path.join(this.boardsDir, boardId, filename)
    const resolved = path.resolve(filepath)
    const boardDir = path.resolve(path.join(this.boardsDir, boardId))
    if (!resolved.startsWith(boardDir + path.sep)) {
      throw new Error('Access denied')
    }

    await writeFile(filepath, content, 'utf-8')
  }

  async deleteBoard(boardId: string): Promise<void> {
    if (!this.isValidBoardId(boardId)) {
      throw new Error('Invalid board ID')
    }

    const boardDir = path.join(this.boardsDir, boardId)
    await rm(boardDir, { recursive: true, force: true })
  }

  async listBoardFiles(boardId: string): Promise<Array<{ filename: string; size: number; updatedAt: string }>> {
    if (!this.isValidBoardId(boardId)) {
      throw new Error('Invalid board ID')
    }

    const boardDir = path.join(this.boardsDir, boardId)
    const entries = await readdir(boardDir)
    const files: Array<{ filename: string; size: number; updatedAt: string }> = []

    for (const entry of entries) {
      if (!entry.endsWith('.md') && !entry.endsWith('.yaml') && !entry.endsWith('.json')) continue
      const filepath = path.join(boardDir, entry)
      const stats = await stat(filepath)
      files.push({
        filename: entry,
        size: stats.size,
        updatedAt: stats.mtime.toISOString(),
      })
    }

    return files
  }

  // ── Widget Data CRUD ──

  async readWidgetData<T = unknown>(boardId: string, dataFile: string): Promise<T> {
    if (!this.isValidBoardId(boardId)) throw new Error('Invalid board ID')
    if (!dataFile.endsWith('.json')) throw new Error('Only JSON data files allowed')

    const filepath = path.join(this.boardsDir, boardId, dataFile)
    const resolved = path.resolve(filepath)
    const boardDir = path.resolve(path.join(this.boardsDir, boardId))
    if (!resolved.startsWith(boardDir + path.sep) && resolved !== boardDir + path.sep + dataFile) {
      throw new Error('Access denied')
    }

    try {
      const raw = await readFile(filepath, 'utf-8')
      return JSON.parse(raw) as T
    } catch {
      return [] as unknown as T
    }
  }

  async saveWidgetData<T = unknown>(boardId: string, dataFile: string, data: T): Promise<void> {
    if (!this.isValidBoardId(boardId)) throw new Error('Invalid board ID')
    if (!dataFile.endsWith('.json')) throw new Error('Only JSON data files allowed')

    const filepath = path.join(this.boardsDir, boardId, dataFile)
    const resolved = path.resolve(filepath)
    const boardDir = path.resolve(path.join(this.boardsDir, boardId))
    if (!resolved.startsWith(boardDir + path.sep) && resolved !== boardDir + path.sep + dataFile) {
      throw new Error('Access denied')
    }

    await writeFile(filepath, JSON.stringify(data, null, 2), 'utf-8')
  }

  /** AI Agent 批量更新任务 */
  async agentUpdateTasks(boardId: string, payload: {
    source: string
    updatedAt?: string
    tasks: Array<{ id?: string; title: string; status: string; detail?: string }>
  }): Promise<void> {
    const existing = await this.readWidgetData<Array<Record<string, unknown>>>(boardId, 'tasks.json')
    const now = payload.updatedAt || new Date().toISOString()

    for (const task of payload.tasks) {
      const idx = task.id ? existing.findIndex(t => t.id === task.id) : -1
      if (idx >= 0) {
        existing[idx] = { ...existing[idx], ...task, source: 'agent', updatedAt: now }
      } else {
        existing.push({
          id: `agent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...task,
          source: 'agent',
          updatedAt: now,
        })
      }
    }

    await this.saveWidgetData(boardId, 'tasks.json', existing)
  }

  /** 确保默认看板存在 */
  async ensureDefaultBoard(): Promise<void> {
    const boards = await this.listBoards()
    if (boards.length === 0) {
      await this.createBoard('我的看板', 'personal-dashboard')
    }
  }

  getPresets(): BoardPreset[] {
    return BOARD_PRESETS
  }
}

// ── 预设模板 ──

const BOARD_PRESETS: BoardPreset[] = [
  {
    id: 'personal-dashboard',
    name: '个人仪表盘',
    description: '最近文件 + 任务 + 日历 + 待办',
    widgets: [
      { id: 'recent-1', type: 'recent-files', title: '最近文件', file: null, dataFile: 'recent-files.json', position: { row: 0, col: 0 }, x: 0, y: 0, w: 4, h: 4, minW: 3, minH: 2 },
      { id: 'tasks-1', type: 'tasks', title: '任务视图', file: null, dataFile: 'tasks.json', position: { row: 0, col: 1 }, x: 4, y: 0, w: 8, h: 5, minW: 4, minH: 3 },
      { id: 'calendar-1', type: 'calendar', title: '日历', file: null, dataFile: 'calendar.json', position: { row: 1, col: 0 }, x: 0, y: 4, w: 6, h: 6, minW: 4, minH: 4 },
      { id: 'todos-1', type: 'todos', title: '待办事项', file: null, dataFile: 'todos.json', position: { row: 1, col: 1 }, x: 6, y: 5, w: 6, h: 4, minW: 3, minH: 3 },
    ],
  },
  {
    id: 'work-daily',
    name: '工作日报',
    description: '任务 + 备忘录 + 提醒 + 日历',
    widgets: [
      { id: 'tasks-1', type: 'tasks', title: '任务视图', file: null, dataFile: 'tasks.json', position: { row: 0, col: 0 }, x: 0, y: 0, w: 6, h: 5, minW: 4, minH: 3 },
      { id: 'memo-1', type: 'memo', title: '备忘录', file: null, dataFile: 'memo.json', position: { row: 0, col: 1 }, x: 6, y: 0, w: 6, h: 5, minW: 3, minH: 3 },
      { id: 'reminders-1', type: 'reminders', title: '事项提醒', file: null, dataFile: 'reminders.json', position: { row: 1, col: 0 }, x: 0, y: 5, w: 4, h: 4, minW: 3, minH: 3 },
      { id: 'calendar-1', type: 'calendar', title: '日历', file: null, dataFile: 'calendar.json', position: { row: 1, col: 1 }, x: 4, y: 5, w: 8, h: 6, minW: 4, minH: 4 },
    ],
  },
  {
    id: 'project-management',
    name: '项目管理',
    description: '任务(全宽) + 待办 + 自定义视图',
    widgets: [
      { id: 'tasks-1', type: 'tasks', title: '任务视图', file: null, dataFile: 'tasks.json', position: { row: 0, col: 0 }, x: 0, y: 0, w: 12, h: 5, minW: 4, minH: 3 },
      { id: 'todos-1', type: 'todos', title: '待办事项', file: null, dataFile: 'todos.json', position: { row: 1, col: 0 }, x: 0, y: 5, w: 6, h: 4, minW: 3, minH: 3 },
      { id: 'custom-1', type: 'custom-view', title: '自定义视图', file: null, dataFile: 'custom-view.json', position: { row: 1, col: 1 }, x: 6, y: 5, w: 6, h: 4, minW: 3, minH: 3 },
    ],
  },
  {
    id: 'meeting-notes',
    name: '会议记录',
    description: '日历 + 备忘录 + 待办',
    widgets: [
      { id: 'calendar-1', type: 'calendar', title: '日历', file: null, dataFile: 'calendar.json', position: { row: 0, col: 0 }, x: 0, y: 0, w: 6, h: 6, minW: 4, minH: 4 },
      { id: 'memo-1', type: 'memo', title: '备忘录', file: null, dataFile: 'memo.json', position: { row: 0, col: 1 }, x: 6, y: 0, w: 6, h: 4, minW: 3, minH: 3 },
      { id: 'todos-1', type: 'todos', title: '待办事项', file: null, dataFile: 'todos.json', position: { row: 1, col: 1 }, x: 6, y: 4, w: 6, h: 4, minW: 3, minH: 3 },
    ],
  },
]

// ── 天气服务 ──

// ── 天气服务（使用 Open-Meteo，国内可访问，无需 API Key） ──

// 预置城市经纬度，省去 geocoding 请求
const CITY_COORDS: Record<string, { lat: number; lon: number; name: string }> = {
  'shanghai': { lat: 31.23, lon: 121.47, name: '上海' },
  '上海': { lat: 31.23, lon: 121.47, name: '上海' },
  'beijing': { lat: 39.90, lon: 116.40, name: '北京' },
  '北京': { lat: 39.90, lon: 116.40, name: '北京' },
  'guangzhou': { lat: 23.13, lon: 113.26, name: '广州' },
  '广州': { lat: 23.13, lon: 113.26, name: '广州' },
  'shenzhen': { lat: 22.54, lon: 114.06, name: '深圳' },
  '深圳': { lat: 22.54, lon: 114.06, name: '深圳' },
  'hangzhou': { lat: 30.27, lon: 120.15, name: '杭州' },
  '杭州': { lat: 30.27, lon: 120.15, name: '杭州' },
  'chengdu': { lat: 30.57, lon: 104.07, name: '成都' },
  '成都': { lat: 30.57, lon: 104.07, name: '成都' },
  'nanjing': { lat: 32.06, lon: 118.80, name: '南京' },
  '南京': { lat: 32.06, lon: 118.80, name: '南京' },
  'wuhan': { lat: 30.59, lon: 114.31, name: '武汉' },
  '武汉': { lat: 30.59, lon: 114.31, name: '武汉' },
  'xian': { lat: 34.26, lon: 108.94, name: '西安' },
  '西安': { lat: 34.26, lon: 108.94, name: '西安' },
  'chongqing': { lat: 29.56, lon: 106.55, name: '重庆' },
  '重庆': { lat: 29.56, lon: 106.55, name: '重庆' },
  'suzhou': { lat: 31.30, lon: 120.62, name: '苏州' },
  '苏州': { lat: 31.30, lon: 120.62, name: '苏州' },
  'tianjin': { lat: 39.13, lon: 117.20, name: '天津' },
  '天津': { lat: 39.13, lon: 117.20, name: '天津' },
  'tokyo': { lat: 35.68, lon: 139.69, name: 'Tokyo' },
  'london': { lat: 51.51, lon: -0.13, name: 'London' },
  'new york': { lat: 40.71, lon: -74.01, name: 'New York' },
  'paris': { lat: 48.86, lon: 2.35, name: 'Paris' },
  'seoul': { lat: 37.57, lon: 126.98, name: 'Seoul' },
  'singapore': { lat: 1.35, lon: 103.82, name: 'Singapore' },
}

export function netFetch(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = net.request(url)
    let body = ''
    request.on('response', (response) => {
      response.on('data', (chunk) => { body += chunk.toString() })
      response.on('end', () => resolve(body))
    })
    request.on('error', reject)
    request.end()
  })
}

// WMO 天气代码映射
function wmoToDescription(code: number): string {
  const map: Record<number, string> = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail',
  }
  return map[code] || 'Cloudy'
}

async function geocodeCity(city: string): Promise<{ lat: number; lon: number; name: string }> {
  // 先查预置表
  const key = city.toLowerCase().trim()
  if (CITY_COORDS[key]) return CITY_COORDS[key]

  // 在线 geocoding (Open-Meteo 自带)
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh`
  const body = await netFetch(url)
  const data = JSON.parse(body)
  if (!data.results || data.results.length === 0) {
    throw new Error(`未找到城市: ${city}`)
  }
  const r = data.results[0]
  return { lat: r.latitude, lon: r.longitude, name: r.name || city }
}

export async function fetchWeather(city: string): Promise<{
  temperature: number
  description: string
  humidity: number
  wind: number
  forecast: Array<{ date: string; high: number; low: number; description: string }>
}> {
  const coords = await geocodeCity(city)
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`

  const body = await netFetch(url)
  const data = JSON.parse(body)

  const current = data.current || {}
  const daily = data.daily || {}

  const forecast = (daily.time || []).slice(1, 4).map((date: string, i: number) => ({
    date,
    high: Math.round(daily.temperature_2m_max?.[i + 1] ?? 0),
    low: Math.round(daily.temperature_2m_min?.[i + 1] ?? 0),
    description: wmoToDescription(daily.weather_code?.[i + 1] ?? 0),
  }))

  return {
    temperature: Math.round(current.temperature_2m ?? 0),
    description: wmoToDescription(current.weather_code ?? 0),
    humidity: Math.round(current.relative_humidity_2m ?? 0),
    wind: Math.round(current.wind_speed_10m ?? 0),
    forecast,
  }
}

export const boardService = new BoardService()
