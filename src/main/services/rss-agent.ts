/**
 * RSS 自动整理智能体
 * 每小时抓取 RSS → LLM 筛选有价值的 → 抓取网页转 MD → 存到「资讯归档/定时汇总」
 */
import { readFile, writeFile, readdir, mkdir, rm } from 'fs/promises'
import { existsSync, createWriteStream, statSync } from 'fs'
import path from 'node:path'
import { net } from 'electron'
import { XMLParser } from 'fast-xml-parser'
import { parse as parseYaml } from 'yaml'
import { BrowserWindow } from 'electron'
import { getBaseDir, getDocsDir } from './app-paths.js'
import { docService, type LLMConfig } from './doc-service.js'
import { netFetch } from './board-service.js'

interface RssSource {
  name: string
  url: string
  enabled: boolean
}

interface ProcessedRecord {
  link: string
  processedAt: string
}

interface AgentState {
  lastRun: string
  processedLinks: ProcessedRecord[]
  sources: RssSource[]
  intervalMinutes: number
  enabled: boolean
}

interface RssItem {
  title: string
  link: string
  description: string
  pubDate: string
  source: string
}

const STATE_FILE = 'rss-agent-state.json'
const DEFAULT_INTERVAL = 60
const HISTORY_DAYS = 7 // 记住 7 天内处理过的链接

class RssAgent {
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private state: AgentState = {
    lastRun: '',
    processedLinks: [],
    sources: [],
    intervalMinutes: DEFAULT_INTERVAL,
    enabled: true,
  }

  private getStatePath(): string {
    return path.join(getBaseDir(), STATE_FILE)
  }

  async loadState(): Promise<void> {
    try {
      const statePath = this.getStatePath()
      if (existsSync(statePath)) {
        const raw = await readFile(statePath, 'utf-8')
        const saved = JSON.parse(raw) as Partial<AgentState>
        this.state = { ...this.state, ...saved }
      }
    } catch (err) {
      console.warn('[RssAgent] Failed to load state:', err)
    }
  }

  private async saveState(): Promise<void> {
    try {
      const cutoff = Date.now() - HISTORY_DAYS * 86400000
      this.state.processedLinks = this.state.processedLinks.filter(
        r => new Date(r.processedAt).getTime() > cutoff
      )
      await writeFile(this.getStatePath(), JSON.stringify(this.state, null, 2), 'utf-8')
    } catch (err) {
      console.warn('[RssAgent] Failed to save state:', err)
    }
  }

  private isAlreadyProcessed(link: string): boolean {
    return this.state.processedLinks.some(r => r.link === link)
  }

  private markProcessed(link: string): void {
    this.state.processedLinks.push({ link, processedAt: new Date().toISOString() })
  }

  /** 从看板数据中同步 RSS 源配置（遍历所有看板） */
  async syncSourcesFromBoard(): Promise<void> {
    try {
      const boardsDir = path.join(getBaseDir(), 'boards')
      if (!existsSync(boardsDir)) return

      const entries = await readdir(boardsDir, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const boardDir = path.join(boardsDir, entry.name)
        const configPath = path.join(boardDir, 'config.yaml')
        if (!existsSync(configPath)) continue

        try {
          const raw = await readFile(configPath, 'utf-8')
          const config = parseYaml(raw) as { widgets?: Array<{ type: string; dataFile: string }> }
          const rssWidget = config.widgets?.find(w => w.type === 'rss-feed')
          if (!rssWidget) continue

          const dataPath = path.join(boardDir, rssWidget.dataFile)
          if (!existsSync(dataPath)) continue

          const dataRaw = await readFile(dataPath, 'utf-8')
          const data = JSON.parse(dataRaw)
          if (data.sources?.length) {
            this.state.sources = data.sources
            console.log(`[RssAgent] Synced ${data.sources.length} sources from board "${entry.name}"`)
            return // 找到就用第一个
          }
        } catch { /* skip this board */ }
      }
    } catch (err) {
      console.warn('[RssAgent] Failed to sync sources from board:', err)
    }
  }

  /** 抓取单个 RSS 源 */
  private async fetchFeed(url: string): Promise<Array<{ title: string; link: string; description: string; pubDate: string }>> {
    try {
      const xml = await netFetch(url)
      const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' })
      const parsed = parser.parse(xml)

      let rawItems: unknown[] = []
      if (parsed.rss?.channel?.item) {
        rawItems = Array.isArray(parsed.rss.channel.item) ? parsed.rss.channel.item : [parsed.rss.channel.item]
      } else if (parsed.feed?.entry) {
        rawItems = Array.isArray(parsed.feed.entry) ? parsed.feed.entry : [parsed.feed.entry]
      }

      return rawItems.slice(0, 50).map((item: unknown) => {
        const it = item as Record<string, unknown>
        return {
          title: String(it.title ?? ''),
          link: String(typeof it.link === 'object' && it.link !== null ? (it.link as Record<string, unknown>)['@_href'] ?? '' : it.link ?? ''),
          description: String(it.description ?? it.summary ?? it.content ?? '').replace(/<[^>]*>/g, '').slice(0, 500),
          pubDate: String(it.pubDate ?? it.published ?? it.updated ?? ''),
        }
      }).filter(it => it.title && it.link)
    } catch (err) {
      console.warn('[RssAgent] Feed fetch error:', url, err)
      return []
    }
  }

  /** 让 LLM 从资讯列表中筛选有价值的（分批处理，每批最多 30 篇） */
  private async llmFilterArticles(items: RssItem[], llmConfig: LLMConfig): Promise<number[]> {
    const BATCH_SIZE = 30
    const allSelected: number[] = []

    for (let batchStart = 0; batchStart < items.length; batchStart += BATCH_SIZE) {
      const batch = items.slice(batchStart, batchStart + BATCH_SIZE)
      const itemList = batch.map((it, i) =>
        `[${batchStart + i}] 【${it.source}】${it.title}\n    ${it.description.slice(0, 100)}`
      ).join('\n')

      const prompt = `你是一个严格的技术资讯筛选助手。以下是最新的资讯列表，请严格筛选，只保留最有价值的 20-30% 的文章。

严格筛选标准（必须同时满足）：
- 必须有实质性的技术深度、独到见解或实战经验，简单的新闻播报不算
- 重要的开源项目发布、重大技术突破、深度技术分析 → 收录
- 普通的产品更新、功能介绍、入门教程、翻译搬运 → 不收录
- 标题党、水文、广告、招聘、活动通知 → 不收录
- 重复或高度相似的主题只保留最好的一篇
- 宁缺毋滥，不确定的不要收录

资讯列表：
${itemList}

请直接返回你认为值得收录的文章编号，用逗号分隔，例如：0,5,7
如果没有值得收录的，返回：无
只返回编号，不要解释。`

      try {
        const result = await this.callLLMRaw(llmConfig, prompt)
        const text = result.trim()
        console.log(`[RssAgent] LLM batch ${batchStart}-${batchStart + batch.length - 1} response (last 200): "${text.slice(-200)}"`)

        if (text === '无' || text.toLowerCase() === 'none') continue

        // 从末尾提取编号列表（格式：逗号/空格分隔的数字）
        // 取最后一段包含连续数字+逗号的文本
        const lastLine = text.split('\n').filter(l => l.trim()).pop() || ''
        const numberPattern = lastLine.match(/[\d,\s]+/)
        if (numberPattern) {
          const nums = numberPattern[0].match(/\d+/g)
          if (nums) {
            const valid = nums.map(Number).filter(n => n >= batchStart && n < batchStart + batch.length)
            allSelected.push(...valid)
          }
        } else {
          // fallback: 寻找所有 [数字] 模式（推理过程中提到的 → 收录的编号）
          const collectedMatches = text.match(/\[(\d+)\].*?(?:收录|值得|推荐|保留)/g)
          if (collectedMatches) {
            for (const m of collectedMatches) {
              const num = m.match(/\[(\d+)\]/)
              if (num) {
                const n = Number(num[1])
                if (n >= batchStart && n < batchStart + batch.length) {
                  allSelected.push(n)
                }
              }
            }
          }
        }
      } catch (err) {
        console.warn(`[RssAgent] LLM filter batch error:`, err)
      }

      // 批次间等待 1 秒
      if (batchStart + BATCH_SIZE < items.length) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }

    return allSelected
  }

  /** 简单的 LLM 调用 */
  private callLLMRaw(config: LLMConfig, prompt: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const body = JSON.stringify({
        model: config.model,
        messages: [
          { role: 'user', content: prompt },
        ],
        max_tokens: 4096,
      })

      const request = net.request({ method: 'POST', url: config.endpoint })
      request.setHeader('Content-Type', 'application/json')
      request.setHeader('Authorization', `Bearer ${config.apiKey}`)
      request.setHeader('User-Agent', 'claude-code/1.0')

      let responseBody = ''
      request.on('response', (response) => {
        response.on('data', (chunk) => { responseBody += chunk.toString() })
        response.on('end', () => {
          if (response.statusCode !== 200) {
            console.warn(`[RssAgent] LLM HTTP ${response.statusCode}: ${responseBody.slice(0, 300)}`)
            reject(new Error(`LLM HTTP ${response.statusCode}`))
            return
          }
          try {
            const data = JSON.parse(responseBody)
            const choice = data.choices?.[0]?.message
            // Kimi Coding 返回 thinking model 格式：reasoning_content 有推理过程，content 有最终答案
            // 优先用 content，如果为空则从 reasoning_content 提取
            const content = choice?.content || ''
            const reasoning = choice?.reasoning_content || ''
            const text = content || reasoning || data.content?.[0]?.text || data.result || null
            if (text && typeof text === 'string') {
              resolve(text)
            } else {
              console.warn('[RssAgent] LLM empty response')
              reject(new Error('LLM: no text in response'))
            }
          } catch {
            reject(new Error(`LLM parse error: ${responseBody.slice(0, 200)}`))
          }
        })
      })
      request.on('error', reject)
      request.write(body)
      request.end()
    })
  }

  /** HTML 转 Markdown */
  private htmlToMarkdown(html: string): string {
    const articleMatch = html.match(/<(?:article|main)[^>]*>([\s\S]*?)<\/(?:article|main)>/i)
    let content = articleMatch ? articleMatch[1] : html

    // 移除无关元素（用循环处理可能嵌套的标签）
    const removeTags = ['script', 'style', 'nav', 'footer', 'header', 'aside', 'noscript', 'iframe', 'form', 'button', 'select', 'textarea']
    for (const tag of removeTags) {
      // 循环移除以处理嵌套
      let prev = ''
      while (prev !== content) {
        prev = content
        content = content.replace(new RegExp(`<${tag}[\\s\\S]*?<\\/${tag}>`, 'gi'), '')
      }
    }
    // SVG 可能嵌套，循环移除
    let prevSvg = ''
    while (prevSvg !== content) {
      prevSvg = content
      content = content.replace(/<svg[\s\S]*?<\/svg>/gi, '')
    }
    // 移除未闭合的 SVG 片段
    content = content.replace(/<svg[^>]*>[\s\S]*$/gi, '')
    // 移除 HTML 注释
    content = content.replace(/<!--[\s\S]*?-->/g, '')
    // 移除 breadcrumb、导航、分享等常见无关区域
    content = content.replace(/<[^>]*class="[^"]*(?:breadcrumb|pagination|share|social|cookie|banner|sidebar|related|comment|signup|newsletter|author-card|avatar)[^"]*"[^>]*>[\s\S]*?<\/(?:div|section|ul|nav|span)>/gi, '')

    // 先将 <br> 转为换行（在列表处理之前）
    content = content.replace(/<br\s*\/?>/gi, '\n')

    // 转换标题
    content = content.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, level, text) => {
      const clean = text.replace(/<[^>]*>/g, '').trim()
      if (!clean || clean === 'Breadcrumb') return ''
      return '\n' + '#'.repeat(Number(level)) + ' ' + clean + '\n\n'
    })
    // 转换图片（在链接之前，避免被链接处理吞掉）
    content = content.replace(/<img[^>]*src="([^"]*)"[^>]*(?:alt="([^"]*)")?[^>]*\/?>/gi, (_m, src, alt) => {
      if (/icon|logo|avatar|tracking|pixel|badge|emoji|favicon/i.test(src)) return ''
      if (src.startsWith('data:') && src.length < 200) return '' // 小 data URI（图标）
      return `![${alt || ''}](${src})`
    })
    // 也匹配 alt 在 src 前面的情况
    content = content.replace(/<img[^>]*alt="([^"]*)"[^>]*src="([^"]*)"[^>]*\/?>/gi, (_m, alt, src) => {
      if (/icon|logo|avatar|tracking|pixel|badge|emoji|favicon/i.test(src)) return ''
      if (src.startsWith('data:') && src.length < 200) return ''
      return `![${alt || ''}](${src})`
    })
    // 转换链接
    content = content.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, text) => {
      const cleanText = text.replace(/<[^>]*>/g, '').trim()
      if (!cleanText) return ''
      if (href.startsWith('/') && !href.startsWith('/http') && cleanText.length < 30) return ''
      return `[${cleanText}](${href})`
    })
    // 转换列表项（过滤空内容）
    content = content.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, text) => {
      const clean = text.replace(/<[^>]*>/g, '').trim()
      if (!clean) return '' // 跳过空列表项
      return '- ' + clean + '\n'
    })
    // 转换粗体
    content = content.replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    // 转换斜体
    content = content.replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
    // 转换代码块
    content = content.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '\n```\n$1\n```\n')
    content = content.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, '\n```\n$1\n```\n')
    content = content.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    // 转换段落和换行
    content = content.replace(/<\/p>/gi, '\n\n')
    content = content.replace(/<\/div>/gi, '\n')
    // 移除剩余标签
    content = content.replace(/<[^>]*>/g, '')
    // HTML 实体
    content = content.replace(/&amp;/g, '&')
    content = content.replace(/&lt;/g, '<')
    content = content.replace(/&gt;/g, '>')
    content = content.replace(/&quot;/g, '"')
    content = content.replace(/&#39;/g, "'")
    content = content.replace(/&nbsp;/g, ' ')
    content = content.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    content = content.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec)))

    // 清理 CSS/Tailwind 类名残留（常见于 SPA 渲染的内容）
    content = content.replace(/^.*(?::first-child|:last-child|\[&>|:mt-\w|:mb-\w|:text-slate|shadow-md|transition-colors|border-slate).*$/gm, '')
    content = content.replace(/^\s*(?:dark:|hover:|focus:)\[.*$/gm, '')
    // 移除 SPA 网站常见的无关文本
    content = content.replace(/^登录后可使用划线和笔记功能.*$/gm, '')

    // 移除空的列表项
    content = content.replace(/^[-*+]\s*$/gm, '')
    // 移除只有装饰性 Unicode 字符的行（图标字体、emoji 占位符等）
    content = content.replace(/^[\s\u2000-\u206F\u2E00-\u2E7F\uFE00-\uFE0F\u200B-\u200F\u2028-\u202F]*$/gm, '')

    // 整理空白
    content = content.replace(/^[ \t]+/gm, '') // 行首缩进
    content = content.replace(/[ \t]+$/gm, '') // 行末空白
    content = content.replace(/\n{3,}/g, '\n\n').trim()

    return content.slice(0, 50000)
  }

  /** 判断提取到的内容是否有效（非 SPA 空壳） */
  private isContentValid(text: string): boolean {
    const clean = text.replace(/\s+/g, ' ').trim()
    if (clean.length < 100) return false
    if (clean.includes('加载中') || clean.includes('Loading')) return false
    // 检查有意义的中文或英文字符比例
    const meaningful = clean.replace(/[^a-zA-Z\u4e00-\u9fff]/g, '')
    return meaningful.length > 50
  }

  /** 下载单个文件 */
  private downloadFile(url: string, dest: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = net.request(url)
      request.setHeader('User-Agent', 'claude-code/1.0')
      request.on('response', (response) => {
        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode}`))
          return
        }
        const stream = createWriteStream(dest)
        response.on('data', (chunk) => stream.write(chunk))
        response.on('end', () => { stream.end(); resolve() })
        response.on('error', reject)
      })
      request.on('error', reject)
      request.end()
    })
  }

  /** 下载图片并替换 Markdown 中的 URL 为本地引用 */
  private async downloadAndReplaceImages(markdown: string, safeTitle: string): Promise<string> {
    // 提取 markdown 中的图片引用 ![alt](url)
    const imgRegex = /!\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g
    const matches: Array<{ full: string; alt: string; url: string }> = []
    let m: RegExpExecArray | null
    while ((m = imgRegex.exec(markdown)) !== null) {
      if (/icon|logo|avatar|tracking|pixel|badge/i.test(m[2])) continue
      matches.push({ full: m[0], alt: m[1], url: m[2] })
    }

    if (matches.length === 0) return markdown

    const assetsDir = path.join(getDocsDir(), '资讯归档', 'assets')
    await mkdir(assetsDir, { recursive: true })

    let result = markdown
    await Promise.allSettled(
      matches.slice(0, 15).map(async (img, i) => {
        try {
          const ext = this.getImageExt(img.url)
          const localName = `${safeTitle.slice(0, 30)}-${i + 1}${ext}`
          const localPath = path.join(assetsDir, localName)
          await this.downloadFile(img.url, localPath)
          // 过滤太小的图片
          try {
            if (statSync(localPath).size < 5120) {
              rm(localPath).catch(() => {})
              return
            }
          } catch { return }
          const docRelativePath = `资讯归档/assets/${localName}`
          result = result.replace(img.full, `![${img.alt}](docs-asset://${encodeURI(docRelativePath)})`)
        } catch {
          // 下载失败保留原始 URL
        }
      })
    )

    return result
  }

  private getImageExt(url: string): string {
    const u = url.split('?')[0].toLowerCase()
    if (u.endsWith('.png')) return '.png'
    if (u.endsWith('.gif')) return '.gif'
    if (u.endsWith('.webp')) return '.webp'
    if (u.endsWith('.svg')) return '.svg'
    return '.jpg'
  }

  /** 用隐藏的 BrowserWindow 加载 SPA 页面，等 JS 渲染后提取 HTML */
  private async fetchWithBrowser(url: string): Promise<string> {
    const win = new BrowserWindow({
      width: 1200,
      height: 800,
      show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true },
    })

    try {
      await win.loadURL(url)
      // 等待 JS 渲染
      await new Promise(resolve => setTimeout(resolve, 5000))

      const html = await win.webContents.executeJavaScript(`
        (() => {
          const main = document.querySelector('main') || document.querySelector('article') || document.body;
          return main?.innerHTML || '';
        })()
      `)
      return html
    } finally {
      win.close()
    }
  }

  /** 执行一次 */
  async runOnce(): Promise<{ total: number; selected: number; saved: number; errors: number }> {
    if (this.running) return { total: 0, selected: 0, saved: 0, errors: 0 }
    this.running = true

    const result = { total: 0, selected: 0, saved: 0, errors: 0 }

    try {
      await this.syncSourcesFromBoard()

      const enabledSources = this.state.sources.filter(s => s.enabled)
      if (enabledSources.length === 0) {
        console.log('[RssAgent] No enabled sources, skipping')
        return result
      }

      // 1. 抓取所有 RSS
      const allItems: RssItem[] = []
      for (const src of enabledSources) {
        const items = await this.fetchFeed(src.url)
        allItems.push(...items.map(it => ({ ...it, source: src.name })))
      }

      // 过滤已处理过的
      const newItems = allItems.filter(it => !this.isAlreadyProcessed(it.link))
      result.total = newItems.length

      if (newItems.length === 0) {
        console.log('[RssAgent] No new items to process')
        this.state.lastRun = new Date().toISOString()
        await this.saveState()
        return result
      }

      console.log(`[RssAgent] ${newItems.length} new items, asking LLM to filter...`)

      // 2. 让 LLM 筛选
      const llmConfig = await docService.readLLMConfig()
      let selectedIndices: number[]

      if (llmConfig) {
        selectedIndices = await this.llmFilterArticles(newItems, llmConfig)
      } else {
        // 没有 LLM 配置，全部收录
        selectedIndices = newItems.map((_, i) => i)
      }

      result.selected = selectedIndices.length
      console.log(`[RssAgent] LLM selected ${selectedIndices.length} articles`)

      // 标记所有新文章为已处理（不论是否选中）
      for (const item of newItems) {
        this.markProcessed(item.link)
      }

      // 3. 逐个抓取网页完整内容，转 MD 保存
      const now = new Date()
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

      for (const idx of selectedIndices) {
        const item = newItems[idx]
        try {
          // 抓取网页完整内容，转 Markdown（图片保持在原文位置）
          let markdown = ''
          try {
            const html = await netFetch(item.link)
            const extracted = this.htmlToMarkdown(html)
            if (this.isContentValid(extracted)) {
              markdown = extracted
            } else {
              // netFetch 拿到的是 SPA 空壳，用 BrowserWindow 渲染后提取 HTML
              console.log(`[RssAgent] Content invalid for "${item.title}", trying browser fetch...`)
              try {
                const browserHtml = await this.fetchWithBrowser(item.link)
                const browserMd = this.htmlToMarkdown(browserHtml)
                markdown = this.isContentValid(browserMd) ? browserMd : item.description
              } catch {
                markdown = item.description
              }
            }
          } catch {
            markdown = item.description
          }

          // 下载图片并替换为本地引用
          const safeTitle = item.title.replace(/[<>:"/\\|?*]/g, '-').slice(0, 80)
          markdown = await this.downloadAndReplaceImages(markdown, safeTitle)

          // 构建文档
          const doc = [
            `# ${item.title}`,
            '',
            `> 来源: ${item.source} · ${item.pubDate ? new Date(item.pubDate).toLocaleDateString('zh-CN') : dateStr}`,
            `> 原文: [${item.link}](${item.link})`,
            '',
            '---',
            '',
            markdown,
            '',
          ].join('\n')

          const relativePath = `资讯归档/定时汇总/${dateStr}/${safeTitle}.md`
          await docService.saveDoc(relativePath, doc)
          result.saved++
        } catch (err) {
          console.warn('[RssAgent] Save error:', item.title, err)
          result.errors++
        }
      }

      this.state.lastRun = new Date().toISOString()
      await this.saveState()

      // 通知前端刷新
      BrowserWindow.getAllWindows().forEach(win => {
        win.webContents.send('docs-updated')
      })

      console.log(`[RssAgent] Run complete:`, result)
    } catch (err) {
      console.error('[RssAgent] Run failed:', err)
    } finally {
      this.running = false
    }

    return result
  }

  /** 启动定时任务 */
  start(): void {
    if (this.timer) return
    const interval = (this.state.intervalMinutes || DEFAULT_INTERVAL) * 60 * 1000
    console.log(`[RssAgent] Starting with interval ${this.state.intervalMinutes || DEFAULT_INTERVAL} minutes`)

    // 启动后 2 分钟执行第一次
    setTimeout(() => {
      if (this.state.enabled) {
        this.runOnce().catch(err => console.error('[RssAgent] First run error:', err))
      }
    }, 2 * 60 * 1000)

    this.timer = setInterval(() => {
      if (this.state.enabled) {
        this.runOnce().catch(err => console.error('[RssAgent] Scheduled run error:', err))
      }
    }, interval)
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  getStatus(): { enabled: boolean; lastRun: string; archivedCount: number; intervalMinutes: number } {
    return {
      enabled: this.state.enabled,
      lastRun: this.state.lastRun,
      archivedCount: this.state.processedLinks.length,
      intervalMinutes: this.state.intervalMinutes,
    }
  }

  setEnabled(enabled: boolean): void {
    this.state.enabled = enabled
    this.saveState().catch(() => {})
  }
}

export const rssAgent = new RssAgent()
