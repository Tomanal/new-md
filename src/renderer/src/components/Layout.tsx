import React from 'react'

interface LayoutProps {
  children: React.ReactNode
}

function Layout({ children }: LayoutProps) {
  const handleMinimize = () => {
    window.electronAPI.minimizeWindow()
  }

  const handleMaximize = () => {
    window.electronAPI.maximizeWindow()
  }

  const handleClose = () => {
    window.electronAPI.closeWindow()
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* 顶栏 */}
      <header className="h-12 bg-gray-800 text-white flex items-center justify-between px-4 drag-region">
        <h1 className="text-lg font-semibold">NewMD</h1>

        {/* 窗口控制按钮 */}
        <div className="flex gap-2 no-drag">
          <button
            onClick={handleMinimize}
            className="w-8 h-8 hover:bg-gray-700 rounded flex items-center justify-center"
            title="最小化"
          >
            −
          </button>
          <button
            onClick={handleMaximize}
            className="w-8 h-8 hover:bg-gray-700 rounded flex items-center justify-center"
            title="最大化/还原"
          >
            □
          </button>
          <button
            onClick={handleClose}
            className="w-8 h-8 hover:bg-red-600 rounded flex items-center justify-center"
            title="关闭"
          >
            ×
          </button>
        </div>
      </header>

      {/* 内容区 */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}

export default Layout
