import { useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import { useAppStore } from './stores/app-store'
import { getStoredMode } from './utils/theme'
import Dashboard from './pages/Dashboard'
import BoardView from './pages/BoardView'
import Editor from './pages/Editor'
import StandaloneEditor from './pages/StandaloneEditor'
import ToastContainer from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'

function App() {
  // 跨窗口主题同步:另一窗口切换主题时,主进程广播 theme-changed;
  // 此处直接切换 html.dark 类并更新 store(不回调 setNativeTheme,避免广播回环)。
  useEffect(() => {
    if (!window.electronAPI?.onThemeChanged) return
    return window.electronAPI.onThemeChanged((isDark) => {
      document.documentElement.classList.toggle('dark', isDark)
      useAppStore.setState({ themeMode: getStoredMode(), isDark })
    })
  }, [])

  return (
    <>
      <ErrorBoundary label="页面">
      <HashRouter>
        <Routes>
          {/* 独立编辑器窗口（无侧边栏） */}
          <Route path="/standalone/:filePath?" element={<StandaloneEditor />} />
          {/* 主窗口布局 */}
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/board/:boardId" element={<BoardView />} />
            <Route path="/editor/:filePath?" element={<Editor />} />
          </Route>
        </Routes>
      </HashRouter>
      </ErrorBoundary>
      <ToastContainer />
    </>
  )
}

export default App
