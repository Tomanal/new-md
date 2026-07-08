export type WidgetType = 'tasks' | 'calendar' | 'reminders' | 'memo' | 'recent-files' | 'todos' | 'weather' | 'custom-view' | 'rss-feed' | 'countdown'

export type TaskStatus = 'todo' | 'doing' | 'blocked' | 'done'

export interface TaskItem {
  id: string
  title: string
  status: TaskStatus
  detail?: string
  source: 'manual' | 'agent'
  updatedAt: string
}

export interface CalendarEvent {
  id: string
  title: string
  date: string
}

export interface ReminderItem {
  id: string
  title: string
  dueAt: string
  done: boolean
}

export interface TodoItem {
  id: string
  title: string
  done: boolean
  group?: string
  linkedDate?: string
  linkedTaskId?: string
  createdAt: string
}

export interface TodosData {
  groups: string[]
  items: TodoItem[]
}

export interface CustomViewItem {
  id: string
  title: string
  url?: string
  content?: string
  category?: string
  source: 'manual' | 'agent'
  createdAt: string
}

export interface CustomViewData {
  tags: string[]
  items: CustomViewItem[]
}

export interface WeatherConfig {
  city: string
  unit: 'celsius' | 'fahrenheit'
  lastFetched?: string
  data?: WeatherData
}

export interface WeatherData {
  temperature: number
  description: string
  humidity: number
  wind: number
  forecast: Array<{ date: string; high: number; low: number; description: string }>
}

export interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date | string
  size: number
}

export interface WidgetConfig {
  id: string
  type: WidgetType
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
  locked?: boolean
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

export interface WidgetDef {
  type: WidgetType
  title: string
  description: string
}

export interface AgentTaskPayload {
  source: string
  updatedAt?: string
  tasks: Array<{
    id?: string
    title: string
    status: TaskStatus
    detail?: string
  }>
}

export interface FileChangedEvent {
  filePath: string
  event: 'add' | 'change' | 'unlink'
}

export interface RssFeedItem {
  title: string
  link: string
  description: string
  pubDate: string
  source?: string
  category?: string
}

export interface RssFeedSource {
  name: string
  url: string
  enabled: boolean
}

export interface RssFeedData {
  sources: RssFeedSource[]
  refreshInterval: number
  maxItems: number
  items: RssFeedItem[]
  lastFetch: string
}

/** 倒数事件的强调色（对应组件内的一套配色映射） */
export type CountdownColor = 'amber' | 'blue' | 'rose' | 'emerald' | 'violet' | 'slate'

export interface CountdownItem {
  id: string
  title: string
  /** 目标时间，ISO 字符串。allDay 时只取日期部分 */
  targetDate: string
  allDay?: boolean
  color?: CountdownColor
  /** 置顶（重要事件标记） */
  pinned?: boolean
  /** 若由日历事件导入，记录来源事件 id，避免重复导入 */
  linkedEventId?: string
  createdAt: string
}

export interface CountdownData {
  items: CountdownItem[]
}

/** Widget 默认配置 */
export const WIDGET_DEFAULTS: Record<WidgetType, { w: number; h: number; minW: number; minH: number; title: string; dataFile: string }> = {
  'tasks':        { w: 6, h: 5, minW: 4, minH: 3, title: '任务视图', dataFile: 'tasks.json' },
  'calendar':     { w: 6, h: 6, minW: 4, minH: 4, title: '日历', dataFile: 'calendar.json' },
  'todos':        { w: 4, h: 4, minW: 3, minH: 3, title: '待办事项', dataFile: 'todos.json' },
  'reminders':    { w: 4, h: 4, minW: 3, minH: 3, title: '事项提醒', dataFile: 'reminders.json' },
  'memo':         { w: 4, h: 4, minW: 3, minH: 3, title: '备忘录', dataFile: 'memo.json' },
  'recent-files': { w: 4, h: 4, minW: 3, minH: 2, title: '最近文件', dataFile: 'recent-files.json' },
  'weather':      { w: 4, h: 4, minW: 3, minH: 3, title: '天气', dataFile: 'weather.json' },
  'custom-view':  { w: 6, h: 4, minW: 3, minH: 3, title: '自定义视图', dataFile: 'custom-view.json' },
  'rss-feed':     { w: 6, h: 5, minW: 4, minH: 3, title: '资讯订阅', dataFile: 'rss-feed.json' },
  'countdown':    { w: 4, h: 4, minW: 3, minH: 3, title: '事件倒数', dataFile: 'countdown.json' },
}
