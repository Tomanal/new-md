import { HashRouter, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import Dashboard from './pages/Dashboard'
import BoardView from './pages/BoardView'
import Editor from './pages/Editor'
import StandaloneEditor from './pages/StandaloneEditor'
import ToastContainer from './components/Toast'

function App() {
  return (
    <>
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
      <ToastContainer />
    </>
  )
}

export default App
