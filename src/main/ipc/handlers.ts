import { ipcMain, BrowserWindow, shell } from 'electron'
import { registerNoteHandlers } from './note-handlers.js'
import { registerBoardHandlers } from './board-handlers.js'
import { registerDocHandlers } from './doc-handlers.js'
import { registerBackupHandlers } from './backup-handlers.js'
import { netFetch } from '../services/board-service.js'

export function registerIpcHandlers() {
  // 测试通信
  ipcMain.handle('ping', async () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Received ping from renderer')
    }
    return 'pong'
  })

  // 窗口控制
  ipcMain.on('window:minimize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    window?.minimize()
  })

  ipcMain.on('window:maximize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (window?.isMaximized()) {
      window.unmaximize()
    } else {
      window?.maximize()
    }
  })

  ipcMain.on('window:close', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    window?.close()
  })

  // 设置窗口是否可调整大小
  ipcMain.handle('window:setResizable', (event, resizable: boolean) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (window) {
      window.setResizable(resizable)
      // 同时设置最大化按钮状态
      window.setMaximizable(resizable)
      return true
    }
    return false
  })

  // 获取窗口锁定状态
  ipcMain.handle('window:isResizable', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    return window?.isResizable() ?? true
  })

  // 设置窗口置顶
  ipcMain.handle('window:setAlwaysOnTop', (event, alwaysOnTop: boolean) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (window) {
      window.setAlwaysOnTop(alwaysOnTop, 'floating')
      return true
    }
    return false
  })

  // 在系统浏览器打开 URL
  ipcMain.handle('shell:openExternal', (_event, url: string) => {
    return shell.openExternal(url)
  })

  // 抓取网页内容并提取正文
  ipcMain.handle('web:fetchContent', async (_event, url: string) => {
    try {
      const html = await netFetch(url)
      const title = extractTitle(html)
      const text = extractReadableText(html)
      return { title, text }
    } catch (err) {
      console.error('Failed to fetch web content:', err)
      throw err
    }
  })

  // 注册笔记相关的 IPC 处理器
  registerNoteHandlers()

  // 注册看板相关的 IPC 处理器
  registerBoardHandlers()

  // 注册文档相关的 IPC 处理器
  registerDocHandlers()

  // 注册数据备份/恢复相关的 IPC 处理器
  registerBackupHandlers()

  if (process.env.NODE_ENV === 'development') {
    console.log('IPC handlers registered')
  }
}

function extractTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  return match ? match[1].replace(/\s+/g, ' ').trim() : ''
}

function extractReadableText(html: string): string {
  // 优先提取 <article> 或 <main> 中的内容
  let body = html
  const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i)
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)
  if (articleMatch) {
    body = articleMatch[1]
  } else if (mainMatch) {
    body = mainMatch[1]
  }

  let text = body
  // 移除 script, style, nav, header, footer, aside 及其内容
  text = text.replace(/<(script|style|nav|header|footer|aside|noscript|iframe|svg|form)[^>]*>[\s\S]*?<\/\1>/gi, '')
  // 移除 HTML 注释
  text = text.replace(/<!--[\s\S]*?-->/g, '')
  // 将标题标签转为 Markdown
  text = text.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n')
  text = text.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n')
  text = text.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n')
  text = text.replace(/<h[4-6][^>]*>([\s\S]*?)<\/h[4-6]>/gi, '\n#### $1\n')
  // 将列表项转为 Markdown
  text = text.replace(/<li[^>]*>/gi, '\n- ')
  // 将链接转为 Markdown
  text = text.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
  // 将 br/p/div 转换为换行
  text = text.replace(/<(br|p|div)[^>]*>/gi, '\n')
  // 将粗体/斜体转为 Markdown
  text = text.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
  text = text.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
  // 将代码块转为 Markdown
  text = text.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
  text = text.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, '\n```\n$1\n```\n')
  // 移除所有剩余 HTML 标签
  text = text.replace(/<[^>]+>/g, '')
  // 解码常见 HTML 实体
  text = text.replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec)))
  // 整理空白
  text = text.replace(/[ \t]+/g, ' ')
  text = text.replace(/\n[ \t]+/g, '\n')
  text = text.replace(/\n{3,}/g, '\n\n')
  text = text.trim()
  // 限制长度
  if (text.length > 15000) text = text.slice(0, 15000) + '\n\n...(内容已截断)'
  return text
}
