import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, ExternalLink, BookmarkPlus, Loader2, CheckCircle2, AlertCircle, ArrowLeft, ArrowRight, RotateCw } from 'lucide-react'
import type { RssFeedItem } from '../types/board'

interface Props {
  article: RssFeedItem
  onClose: () => void
}

export default function ArticleReader({ article, onClose }: Props) {
  const webviewRef = useRef<HTMLElement>(null)
  const [webviewLoading, setWebviewLoading] = useState(true)
  const [webviewError, setWebviewError] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [archiveResult, setArchiveResult] = useState<'success' | 'error' | ''>('')
  const [currentUrl, setCurrentUrl] = useState(article.link)

  useEffect(() => {
    const wv = webviewRef.current as unknown as {
      addEventListener: (event: string, handler: (...args: unknown[]) => void) => void
      removeEventListener: (event: string, handler: (...args: unknown[]) => void) => void
    }
    if (!wv) return

    const onStartLoading = () => { setWebviewLoading(true); setWebviewError(false) }
    const onStopLoading = () => setWebviewLoading(false)
    const onFailLoad = () => { setWebviewError(true); setWebviewLoading(false) }
    const onNavigate = (e: unknown) => {
      const event = e as { url?: string }
      if (event.url) setCurrentUrl(event.url)
    }

    wv.addEventListener('did-start-loading', onStartLoading)
    wv.addEventListener('did-stop-loading', onStopLoading)
    wv.addEventListener('did-fail-load', onFailLoad)
    wv.addEventListener('did-navigate', onNavigate)
    wv.addEventListener('did-navigate-in-page', onNavigate)

    return () => {
      wv.removeEventListener('did-start-loading', onStartLoading)
      wv.removeEventListener('did-stop-loading', onStopLoading)
      wv.removeEventListener('did-fail-load', onFailLoad)
      wv.removeEventListener('did-navigate', onNavigate)
      wv.removeEventListener('did-navigate-in-page', onNavigate)
    }
  }, [])

  // 从 webview 渲染后的 DOM 提取内容 + 图片（支持 SPA）
  const extractWebviewContent = useCallback(async (): Promise<{ title: string; text: string; images: string[] }> => {
    const wv = webviewRef.current as unknown as {
      executeJavaScript?: (code: string) => Promise<string>
    }
    if (wv?.executeJavaScript) {
      try {
        const result = await wv.executeJavaScript(`
          (() => {
            const title = document.title || '';
            const article = document.querySelector('article') || document.querySelector('main') || document.body;
            const clone = article.cloneNode(true);
            clone.querySelectorAll('nav, footer, aside, script, style, noscript, iframe, header').forEach(el => el.remove());
            const text = clone.innerText || clone.textContent || '';
            // 提取图片 URL（过滤小图标、base64）
            const imgs = Array.from(clone.querySelectorAll('img'))
              .map(img => img.src)
              .filter(src => src && src.startsWith('http') && !src.includes('avatar') && !src.includes('icon') && !src.includes('logo'));
            return JSON.stringify({ title, text: text.slice(0, 15000), images: imgs.slice(0, 20) });
          })()
        `)
        return JSON.parse(result)
      } catch (err) {
        console.warn('webview extract failed:', err)
      }
    }
    // fallback
    const res = await window.electronAPI.fetchWebContent(currentUrl || article.link)
    return { ...res, images: [] }
  }, [currentUrl, article.link])

  const handleOpenInBrowser = useCallback(() => {
    window.electronAPI.openExternal(currentUrl)
  }, [currentUrl])

  const handleArchive = useCallback(async () => {
    setArchiving(true)
    setArchiveResult('')
    try {
      const res = await extractWebviewContent()
      const pageTitle = res.title || article.title
      const textToArchive = res.text || article.description || article.title
      const urlToArchive = currentUrl || article.link

      await window.electronAPI.archiveArticle({
        title: pageTitle,
        url: urlToArchive,
        text: textToArchive,
        images: res.images || [],
      })

      setArchiveResult('success')
      window.dispatchEvent(new CustomEvent('docs-updated'))
      setTimeout(() => setArchiveResult(''), 5000)
    } catch (err) {
      console.error('Archive failed:', err)
      setArchiveResult('error')
      setTimeout(() => setArchiveResult(''), 3000)
    } finally {
      setArchiving(false)
    }
  }, [article, currentUrl, extractWebviewContent])

  const goBack = () => {
    const wv = webviewRef.current as unknown as { goBack?: () => void }
    wv?.goBack?.()
  }
  const goForward = () => {
    const wv = webviewRef.current as unknown as { goForward?: () => void }
    wv?.goForward?.()
  }
  const reload = () => {
    const wv = webviewRef.current as unknown as { reload?: () => void }
    wv?.reload?.()
  }

  const formatTime = (dateStr: string) => {
    if (!dateStr) return ''
    try {
      return new Date(dateStr).toLocaleString('zh-CN', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    } catch { return '' }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm dark:bg-black/60" onClick={onClose}>
      <div
        className="relative flex h-[90vh] w-[900px] max-w-[95vw] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-700 dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50 dark:ring-1 dark:ring-white/5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-2.5 dark:border-slate-700">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{article.title}</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              {article.source && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-500 dark:bg-slate-700/50 dark:text-slate-400">{article.source}</span>
              )}
              {article.pubDate && <span>{formatTime(article.pubDate)}</span>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-1.5 border-b border-slate-50 px-4 py-1.5 dark:border-slate-700/60">
          {/* Navigation */}
          <button onClick={goBack} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300" title="后退">
            <ArrowLeft size={14} />
          </button>
          <button onClick={goForward} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300" title="前进">
            <ArrowRight size={14} />
          </button>
          <button onClick={reload} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700/50 dark:hover:text-slate-300" title="刷新">
            <RotateCw size={13} />
          </button>

          {/* URL bar */}
          <div className="mx-1.5 min-w-0 flex-1 truncate rounded bg-slate-50 px-2.5 py-1 text-[11px] text-slate-400 dark:bg-slate-900/40">
            {currentUrl}
          </div>

          {/* Actions */}
          <button
            onClick={handleOpenInBrowser}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700/50"
          >
            <ExternalLink size={12} />
            浏览器
          </button>
          <button
            onClick={() => void handleArchive()}
            disabled={archiving}
            className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] text-blue-600 transition-colors hover:bg-blue-100 disabled:opacity-40 dark:border-blue-500/30 dark:bg-blue-500/20 dark:text-blue-300 dark:hover:bg-blue-500/30"
          >
            {archiving ? (
              <><Loader2 size={12} className="animate-spin" /> 归档中</>
            ) : archiveResult === 'success' ? (
              <><CheckCircle2 size={12} className="text-emerald-500 dark:text-emerald-400" /> 已归档</>
            ) : archiveResult === 'error' ? (
              <><AlertCircle size={12} className="text-rose-500 dark:text-rose-400" /> 失败</>
            ) : (
              <><BookmarkPlus size={12} /> 总结归档</>
            )}
          </button>
        </div>

        {/* Webview */}
        <div className="relative flex-1">
          {webviewLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 dark:bg-slate-900/80">
              <Loader2 size={20} className="animate-spin text-slate-400" />
              <span className="ml-2 text-sm text-slate-400">加载中...</span>
            </div>
          )}
          {webviewError && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white dark:bg-slate-900">
              <AlertCircle size={28} className="text-slate-300 dark:text-slate-600" />
              <span className="text-sm text-slate-400">页面加载失败</span>
              <button
                onClick={handleOpenInBrowser}
                className="rounded-lg bg-blue-50 px-4 py-2 text-xs text-blue-600 hover:bg-blue-100 dark:bg-blue-500/20 dark:text-blue-300 dark:hover:bg-blue-500/30"
              >
                在浏览器中打开
              </button>
            </div>
          )}
          {/* eslint-disable-next-line @typescript-eslint/ban-ts-comment */}
          {/* @ts-ignore webview is an Electron-specific element */}
          <webview
            ref={webviewRef}
            src={article.link}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      </div>
    </div>,
    document.body
  )
}
