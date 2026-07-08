import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface Props {
  children: ReactNode
  /** 出错时兜底卡片上展示的名称，如组件标题 */
  label?: string
  /** 自定义兜底渲染 */
  fallback?: (error: Error, reset: () => void) => ReactNode
}

interface State {
  error: Error | null
}

/**
 * 通用 React 错误边界：隔离单个子树(如某个看板组件)的渲染异常，
 * 避免脏数据 / 越界访问把整棵 React 树卸载成白屏。
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', this.props.label ?? '', error, info.componentStack)
  }

  reset = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (error) {
      if (this.props.fallback) return this.props.fallback(error, this.reset)
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/40 p-4 text-center dark:border-rose-800/60 dark:bg-rose-500/10">
          <AlertTriangle size={22} className="text-rose-500 dark:text-rose-400" />
          <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
            {this.props.label ?? '内容'}加载出错
          </p>
          <p className="max-w-full truncate text-xs text-rose-500/80 dark:text-rose-400/70">{error.message}</p>
          <button
            onClick={this.reset}
            className="mt-1 rounded-lg border border-rose-200 px-3 py-1 text-xs text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-800/60 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            重试
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
