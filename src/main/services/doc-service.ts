import { mkdir, readdir, readFile, stat, writeFile, rm } from 'fs/promises'
import { existsSync, createWriteStream, statSync } from 'fs'
import path from 'node:path'
import { net } from 'electron'
import { getDocsDir, getSettingsPath } from './app-paths.js'

export interface DocInfo {
  filename: string
  /** Relative path from docs root, e.g. "技术经验/xxx.md" */
  relativePath: string
  title: string
  category: string
  size: number
  updatedAt: string
}

export interface LLMConfig {
  endpoint: string
  apiKey: string
  model: string
}

export class DocService {
  private docsDir: string
  private settingsPath: string

  constructor() {
    this.docsDir = getDocsDir()
    this.settingsPath = getSettingsPath()
  }

  getDocsDirectory(): string {
    return this.docsDir
  }

  private async ensureDocsDir(): Promise<void> {
    await mkdir(this.docsDir, { recursive: true })
  }

  private assertInside(filepath: string): void {
    const resolved = path.resolve(filepath)
    if (!resolved.startsWith(path.resolve(this.docsDir))) throw new Error('Access denied')
  }

  /** List all categories (subdirectories, recursively) */
  async listCategories(): Promise<string[]> {
    await this.ensureDocsDir()
    const categories: string[] = []
    const scan = async (dir: string, prefix: string) => {
      try {
        const entries = await readdir(dir, { withFileTypes: true })
        for (const entry of entries) {
          if (!entry.isDirectory() || entry.name === 'assets') continue
          const catPath = prefix ? `${prefix}/${entry.name}` : entry.name
          categories.push(catPath)
          await scan(path.join(dir, entry.name), catPath)
        }
      } catch { /* skip */ }
    }
    await scan(this.docsDir, '')
    return categories.sort()
  }

  /** Create a category directory */
  async createCategory(name: string): Promise<void> {
    const safeName = name.replace(/[<>:"/\\|?*]/g, '-').trim()
    if (!safeName) throw new Error('Invalid category name')
    await mkdir(path.join(this.docsDir, safeName), { recursive: true })
  }

  /** List all docs, recursively scanning subdirectories */
  async listDocs(): Promise<DocInfo[]> {
    await this.ensureDocsDir()
    const docs: DocInfo[] = []

    const scanDir = async (dir: string, categoryPath: string) => {
      try {
        const entries = await readdir(dir, { withFileTypes: true })
        for (const entry of entries) {
          if (entry.name === 'assets') continue // 跳过图片资源目录
          const fullPath = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            const subCategory = categoryPath ? `${categoryPath}/${entry.name}` : entry.name
            await scanDir(fullPath, subCategory)
          } else if (entry.name.endsWith('.md')) {
            const stats = await stat(fullPath)
            const relativePath = categoryPath ? `${categoryPath}/${entry.name}` : entry.name
            docs.push({
              filename: entry.name,
              relativePath,
              title: entry.name.replace(/\.md$/, ''),
              category: categoryPath,
              size: stats.size,
              updatedAt: stats.mtime.toISOString(),
            })
          }
        }
      } catch { /* skip unreadable dirs */ }
    }

    await scanDir(this.docsDir, '')
    return docs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }

  async readDoc(relativePath: string): Promise<string> {
    const filepath = path.join(this.docsDir, relativePath)
    this.assertInside(filepath)
    return readFile(filepath, 'utf-8')
  }

  async saveDoc(relativePath: string, content: string): Promise<void> {
    await this.ensureDocsDir()
    const filepath = path.join(this.docsDir, relativePath)
    this.assertInside(filepath)
    // Ensure parent directory exists (for category subdirs)
    await mkdir(path.dirname(filepath), { recursive: true })
    await writeFile(filepath, content, 'utf-8')
  }

  async deleteDoc(relativePath: string): Promise<void> {
    const filepath = path.join(this.docsDir, relativePath)
    this.assertInside(filepath)
    await rm(filepath)
  }

  async readLLMConfig(): Promise<LLMConfig | null> {
    try {
      if (!existsSync(this.settingsPath)) return null
      const raw = await readFile(this.settingsPath, 'utf-8')
      const settings = JSON.parse(raw)
      // 只要有 endpoint 即视为已配置(部分本地/自建端点无需 apiKey);
      // 避免用户清空 apiKey 时把已保存的 endpoint/model 在设置页里一并"隐藏"
      if (!settings.llm?.endpoint) return null
      return settings.llm as LLMConfig
    } catch {
      return null
    }
  }

  async saveLLMConfig(config: LLMConfig): Promise<void> {
    let settings: Record<string, unknown> = {}
    try {
      if (existsSync(this.settingsPath)) {
        settings = JSON.parse(await readFile(this.settingsPath, 'utf-8'))
      }
    } catch { /* ignore */ }
    settings.llm = config
    await writeFile(this.settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
  }

  async organizeContent(title: string, content: string, category?: string): Promise<string> {
    const llmConfig = await this.readLLMConfig()
    const safeTitle = title.replace(/[<>:"/\\|?*]/g, '-').slice(0, 80)
    const filename = `${safeTitle}.md`
    const relativePath = category ? `${category}/${filename}` : filename
    const isArticle = content.includes('原文链接:')

    if (!llmConfig) {
      const now = new Date().toISOString().split('T')[0]
      let doc: string
      if (isArticle) {
        const linkMatch = content.match(/原文链接:\s*(https?:\/\/\S+)/)
        const link = linkMatch ? linkMatch[1] : ''
        const body = content.replace(/原文链接:\s*https?:\/\/\S+\n*/, '').trim()
        doc = `# ${title}\n\n`
        doc += `> 归档于 ${now}\n\n`
        if (link) doc += `**原文**: [${link}](${link})\n\n`
        doc += `---\n\n`
        doc += body + '\n'
      } else {
        doc = `# ${title}\n\n> 整理于 ${now}\n\n${content}\n`
      }
      await this.saveDoc(relativePath, doc)
      return relativePath
    }

    try {
      const organized = await this.callLLM(llmConfig, title, content)
      await this.saveDoc(relativePath, organized)
      return relativePath
    } catch (err) {
      console.error('LLM organize error:', err)
      const now = new Date().toISOString().split('T')[0]
      const doc = `# ${title}\n\n> 整理于 ${now}（LLM 调用失败，保留原文）\n\n${content}\n`
      await this.saveDoc(relativePath, doc)
      return relativePath
    }
  }

  /**
   * 归档网页文章：下载图片 + LLM 概括 + 生成 Markdown
   */
  async archiveArticle(payload: {
    title: string
    url: string
    text: string
    images: string[]
  }): Promise<string> {
    const { title, url, text, images } = payload
    const safeTitle = title.replace(/[<>:"/\\|?*]/g, '-').slice(0, 80)
    const category = '资讯归档'
    const filename = `${safeTitle}.md`
    const relativePath = `${category}/${filename}`
    const assetsDir = path.join(this.docsDir, category, 'assets')
    await mkdir(assetsDir, { recursive: true })

    // 1. 下载图片（并行，最多 20 张）
    const imageMap = new Map<string, string>() // url -> local relative path
    const imagesToDownload = images.filter(u => u.startsWith('http')).slice(0, 20)
    await Promise.allSettled(
      imagesToDownload.map(async (imgUrl, i) => {
        try {
          const ext = this.getImageExt(imgUrl)
          const localName = `${safeTitle.slice(0, 30)}-${i + 1}${ext}`
          const localPath = path.join(assetsDir, localName)
          await this.downloadFile(imgUrl, localPath)
          // 过滤太小的图片（<5KB 可能是追踪像素或错误响应）
          try {
            const size = statSync(localPath).size
            if (size < 5120) {
              rm(localPath).catch(() => {})
              return
            }
          } catch { return }
          imageMap.set(imgUrl, `assets/${localName}`)
        } catch (err) {
          console.warn('Image download failed:', imgUrl, err)
        }
      })
    )

    // 2. 构建图片 Markdown 引用（使用 docs-asset 自定义协议）
    const imageSection = imageMap.size > 0
      ? '\n\n## 文章配图\n\n' + [...imageMap.entries()].map(([, relativeName]) => {
          const docRelativePath = `${category}/${relativeName}`
          return `![](docs-asset://${encodeURI(docRelativePath)})`
        }).join('\n\n')
      : ''

    // 3. 检测 GitHub 链接并抓取项目信息
    const githubUrls = this.extractGitHubUrls(text + ' ' + url)
    let githubContext = ''
    if (githubUrls.length > 0) {
      const ghResults = await Promise.allSettled(
        githubUrls.slice(0, 5).map(async (ghUrl) => {
          const readme = await this.fetchGitHubReadme(ghUrl)
          return { url: ghUrl, readme }
        })
      )
      const ghSections: string[] = []
      for (const r of ghResults) {
        if (r.status === 'fulfilled' && r.value.readme) {
          ghSections.push(`\n--- GitHub 项目: ${r.value.url} ---\n${r.value.readme.slice(0, 5000)}`)
        }
      }
      if (ghSections.length > 0) {
        githubContext = '\n\n=== 文章引用的 GitHub 项目信息 ===' + ghSections.join('\n')
      }
    }

    // 4. LLM 概括归纳
    const llmConfig = await this.readLLMConfig()
    const now = new Date().toISOString().split('T')[0]
    let doc: string
    const fullText = `原文链接: ${url}\n\n${text}${githubContext}`

    if (llmConfig) {
      try {
        const organized = await this.callLLM(llmConfig, title, fullText)
        doc = organized + imageSection + '\n'
      } catch (err) {
        console.error('LLM organize error:', err)
        doc = this.buildFallbackDoc(title, url, text, now) + imageSection + '\n'
      }
    } else {
      doc = this.buildFallbackDoc(title, url, text, now) + imageSection + '\n'
    }

    await this.saveDoc(relativePath, doc)
    return relativePath
  }

  private buildFallbackDoc(title: string, url: string, text: string, date: string): string {
    let doc = `# ${title}\n\n`
    doc += `> 归档于 ${date}\n\n`
    doc += `**原文**: [${url}](${url})\n\n`
    doc += `---\n\n`
    doc += text
    return doc
  }

  private getImageExt(url: string): string {
    const u = url.split('?')[0].toLowerCase()
    if (u.endsWith('.png')) return '.png'
    if (u.endsWith('.gif')) return '.gif'
    if (u.endsWith('.webp')) return '.webp'
    if (u.endsWith('.svg')) return '.svg'
    return '.jpg'
  }

  private downloadFile(url: string, dest: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = net.request(url)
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

  /** Extract GitHub repo URLs from text */
  private extractGitHubUrls(text: string): string[] {
    const regex = /https?:\/\/github\.com\/([a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+)/g
    const seen = new Set<string>()
    const urls: string[] = []
    let match: RegExpExecArray | null
    while ((match = regex.exec(text)) !== null) {
      const repoUrl = `https://github.com/${match[1].replace(/\.git$/, '')}`
      if (!seen.has(repoUrl)) {
        seen.add(repoUrl)
        urls.push(repoUrl)
      }
    }
    return urls
  }

  /** Fetch README from a GitHub repo */
  private fetchGitHubReadme(ghUrl: string): Promise<string | null> {
    const match = ghUrl.match(/github\.com\/([^/]+\/[^/]+)/)
    if (!match) return Promise.resolve(null)
    const repo = match[1]

    // Try main then master branch
    const branches = ['main', 'master']
    return (async () => {
      for (const branch of branches) {
        const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}/README.md`
        try {
          const content = await this.fetchText(rawUrl)
          if (content) return content
        } catch { /* try next branch */ }
      }
      return null
    })()
  }

  /** Simple text fetch using Electron net */
  private fetchText(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const request = net.request(url)
      let body = ''
      request.on('response', (response) => {
        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode}`))
          return
        }
        response.on('data', (chunk) => { body += chunk.toString() })
        response.on('end', () => resolve(body))
        response.on('error', reject)
      })
      request.on('error', reject)
      request.end()
    })
  }

  private callLLM(config: LLMConfig, title: string, content: string): Promise<string> {
    return new Promise((resolve, reject) => {
      // 如果内容包含"原文链接"，说明是资讯归档，使用专门的 prompt
      const isArticleArchive = content.includes('原文链接:')
      const systemPrompt = isArticleArchive
        ? `你是一个资讯归档助手。用户会提供一篇从网页抓取的文章原文，请你将其整理为一篇完整的 Markdown 归档文档。

要求：
1. 保留文章的核心内容和关键信息，不要丢失重要内容
2. 文档结构：标题 → 摘要（3-5句话概括全文要点）→ 正文（保留完整论述，分章节整理）→ 关键要点（bullet list）→ 原文链接
3. 去除广告、导航栏、评论区等无关噪音
4. 保持 Markdown 格式，使用标题层级、列表、粗体等
5. 使用中文，保持专业简洁
6. 如果内容中包含"GitHub 项目信息"部分，请在文档末尾添加"## 相关项目"章节，对每个项目给出简要介绍（1-3句话概括项目用途和特点），并附上项目链接`
        : '你是一个文档整理助手。用户会提供一些原始内容（任务、资讯、笔记等），请你整理成一个结构化的 Markdown 文档。要求：添加标题、分段、要点提炼、必要时补充说明。保持简洁专业。'
      const userPrompt = isArticleArchive
        ? `请将以下网页内容整理归档为 Markdown 文档：\n\n${content}`
        : `请整理以下内容为一篇文档，标题为「${title}」：\n\n${content}`

      const body = JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 8192,
      })

      const request = net.request({
        method: 'POST',
        url: config.endpoint,
      })
      request.setHeader('Content-Type', 'application/json')
      request.setHeader('Authorization', `Bearer ${config.apiKey}`)
      request.setHeader('User-Agent', 'claude-code/1.0')

      let responseBody = ''
      request.on('response', (response) => {
        response.on('data', (chunk) => { responseBody += chunk.toString() })
        response.on('end', () => {
          try {
            const data = JSON.parse(responseBody)
            const text = data.choices?.[0]?.message?.content || data.content?.[0]?.text || responseBody
            resolve(text)
          } catch {
            resolve(responseBody)
          }
        })
      })
      request.on('error', reject)
      request.write(body)
      request.end()
    })
  }
}

export const docService = new DocService()
