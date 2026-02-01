# Sprint 1: Electron框架搭建 - 实施计划

## 📋 实施概述

**功能**: 搭建 NewMD 应用的 Electron 基础框架
**技术栈**: Electron + Vite + React + TypeScript + TailwindCSS
**预计工期**: 1周 (5个工作日)
**优先级**: P0 (最高)

---

## 🎯 Why - 为什么做这个功能

### 业务价值

这是整个 NewMD 应用的技术基础，必须优先完成：

1. **技术底座**: 为所有后续功能提供稳定的运行环境
2. **开发效率**: 建立规范的开发流程，提升团队协作效率
3. **质量保障**: 配置完善的工具链，确保代码质量

### 用户价值

- 开发者能够快速启动和调试应用
- 用户获得流畅的桌面应用体验
- 应用具备良好的性能和安全性

---

## 📦 What - 要做什么

### 核心交付物

1. ✅ 完整的 Electron 项目结构
2. ✅ 可运行的主窗口应用
3. ✅ 安全的 IPC 通信机制
4. ✅ 配置完善的开发环境
5. ✅ 基础 UI 布局框架

### 功能范围

**包含**:
- ✅ 项目结构初始化
- ✅ 主进程窗口管理
- ✅ 渲染进程 React 应用
- ✅ Preload 安全 API
- ✅ 开发工具配置

**不包含**:
- ❌ Markdown 编辑器
- ❌ 看板功能
- ❌ 数据持久化
- ❌ 应用打包

---

## 🛠️ How - 怎么实现

### 实施阶段

#### Phase 1: 项目初始化 (Day 1)

**目标**: 搭建基础项目结构和配置

**任务清单**:

- [ ] **Task 1.1**: 安装核心依赖
  ```bash
  npm install electron vite react react-dom
  npm install -D @types/react @types/react-dom
  npm install -D vite-plugin-electron electron-builder
  npm install -D typescript @typescript-eslint/eslint-plugin
  npm install -D tailwindcss postcss autoprefixer
  npm install electron-store
  ```

- [ ] **Task 1.2**: 创建目录结构
  ```
  src/
  ├── main/
  ├── renderer/
  ├── preload/
  └── shared/
  ```

- [ ] **Task 1.3**: 配置 TypeScript
  - 创建 `tsconfig.json`
  - 配置 strict 模式
  - 配置路径别名

- [ ] **Task 1.4**: 配置 Vite
  - 创建 `vite.config.ts`
  - 配置 `vite-plugin-electron`
  - 配置开发服务器

- [ ] **Task 1.5**: 配置 TailwindCSS
  - 初始化 Tailwind 配置
  - 创建 `postcss.config.js`
  - 配置全局样式

- [ ] **Task 1.6**: 配置 ESLint + Prettier
  - 创建 `.eslintrc.js`
  - 创建 `.prettierrc`
  - 配置 VS Code 集成

**验收标准**:
- ✅ 所有依赖安装成功
- ✅ 目录结构符合设计
- ✅ TypeScript 编译无错误
- ✅ ESLint 检查通过

---

#### Phase 2: 主进程开发 (Day 2)

**目标**: 实现主进程核心功能

**任务清单**:

- [ ] **Task 2.1**: 创建主进程入口
  - 文件: `src/main/index.ts`
  - 实现应用生命周期管理
  - 配置单实例锁

- [ ] **Task 2.2**: 实现窗口管理器
  - 文件: `src/main/window-manager.ts`
  - 创建主窗口
  - 配置窗口属性
  - 实现窗口事件监听

- [ ] **Task 2.3**: 实现配置存储
  - 文件: `src/main/config/store.ts`
  - 使用 `electron-store`
  - 定义配置接口
  - 设置默认值

- [ ] **Task 2.4**: 实现窗口状态持久化
  - 保存窗口位置和大小
  - 保存最大化状态
  - 恢复窗口状态

- [ ] **Task 2.5**: 配置开发环境
  - 开发模式加载 Vite dev server
  - 生产模式加载打包文件
  - 自动打开 DevTools

**代码示例**:

```typescript
// src/main/window-manager.ts
import { BrowserWindow, screen } from 'electron'
import { store } from './config/store'

export class WindowManager {
  private mainWindow: BrowserWindow | null = null

  createMainWindow(): BrowserWindow {
    const bounds = this.getWindowBounds()

    this.mainWindow = new BrowserWindow({
      ...bounds,
      minWidth: 800,
      minHeight: 600,
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        preload: path.join(__dirname, '../preload/index.js')
      }
    })

    // 窗口准备好后显示
    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow?.show()
    })

    // 保存窗口状态
    this.setupWindowEvents()

    return this.mainWindow
  }

  private getWindowBounds() {
    const savedBounds = store.get('windowBounds')
    const display = screen.getPrimaryDisplay()

    // 验证保存的位置是否有效
    if (this.isValidBounds(savedBounds, display)) {
      return savedBounds
    }

    // 返回默认居中位置
    return this.getDefaultBounds(display)
  }

  private setupWindowEvents() {
    this.mainWindow?.on('close', () => {
      this.saveWindowBounds()
    })
  }

  private saveWindowBounds() {
    if (!this.mainWindow) return

    const bounds = this.mainWindow.getBounds()
    const isMaximized = this.mainWindow.isMaximized()

    store.set('windowBounds', bounds)
    store.set('windowMaximized', isMaximized)
  }
}
```

**验收标准**:
- ✅ 应用成功启动并显示窗口
- ✅ 窗口位置和大小正确恢复
- ✅ 开发模式 DevTools 自动打开
- ✅ 关闭应用后状态正确保存

---

#### Phase 3: Preload 脚本开发 (Day 2)

**目标**: 实现安全的 IPC 通信桥梁

**任务清单**:

- [ ] **Task 3.1**: 创建 Preload 入口
  - 文件: `src/preload/index.ts`
  - 使用 `contextBridge` 暴露 API
  - 实现基础通信方法

- [ ] **Task 3.2**: 定义 API 类型
  - 文件: `src/preload/types.d.ts`
  - 定义 `ElectronAPI` 接口
  - 扩展 `Window` 类型

- [ ] **Task 3.3**: 实现 IPC 处理器
  - 文件: `src/main/ipc-handlers/index.ts`
  - 注册 `ping` 处理器
  - 注册窗口控制处理器

**代码示例**:

```typescript
// src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  // 基础通信测试
  ping: () => ipcRenderer.invoke('ping'),

  // 窗口控制
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
```

```typescript
// src/preload/types.d.ts
export interface ElectronAPI {
  ping: () => Promise<string>
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
```

```typescript
// src/main/ipc-handlers/index.ts
import { ipcMain, BrowserWindow } from 'electron'

export function registerIPCHandlers() {
  // 测试通信
  ipcMain.handle('ping', async () => {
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
}
```

**验收标准**:
- ✅ `window.electronAPI` 在渲染进程可访问
- ✅ `ping()` 调用返回 `'pong'`
- ✅ 窗口控制按钮正常工作
- ✅ TypeScript 类型检查通过

---

#### Phase 4: 渲染进程开发 (Day 3)

**目标**: 实现 React 应用基础框架

**任务清单**:

- [ ] **Task 4.1**: 创建 HTML 模板
  - 文件: `src/renderer/index.html`
  - 配置基础 meta 标签
  - 引入 Tailwind 样式

- [ ] **Task 4.2**: 创建 React 入口
  - 文件: `src/renderer/src/main.tsx`
  - 初始化 React 应用
  - 配置 React Router

- [ ] **Task 4.3**: 创建根组件
  - 文件: `src/renderer/src/App.tsx`
  - 配置路由
  - 实现基础布局

- [ ] **Task 4.4**: 创建布局组件
  - 文件: `src/renderer/src/components/Layout.tsx`
  - 实现顶栏
  - 实现内容区
  - 添加窗口控制按钮

- [ ] **Task 4.5**: 创建首页
  - 文件: `src/renderer/src/pages/Home.tsx`
  - 显示欢迎信息
  - 测试 IPC 通信

- [ ] **Task 4.6**: 配置 Vite (渲染进程)
  - 文件: `src/renderer/vite.config.ts`
  - 配置 React 插件
  - 配置路径别名

**代码示例**:

```tsx
// src/renderer/src/App.tsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App
```

```tsx
// src/renderer/src/components/Layout.tsx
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
            className="w-8 h-8 hover:bg-gray-700 rounded"
          >
            −
          </button>
          <button
            onClick={handleMaximize}
            className="w-8 h-8 hover:bg-gray-700 rounded"
          >
            □
          </button>
          <button
            onClick={handleClose}
            className="w-8 h-8 hover:bg-red-600 rounded"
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
```

```tsx
// src/renderer/src/pages/Home.tsx
import { useState } from 'react'

function Home() {
  const [pingResult, setPingResult] = useState<string>('')

  const handlePing = async () => {
    const result = await window.electronAPI.ping()
    setPingResult(result)
  }

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <h1 className="text-4xl font-bold text-gray-800 mb-4">
        Welcome to NewMD
      </h1>

      <p className="text-gray-600 mb-8">
        智能看板笔记应用
      </p>

      <button
        onClick={handlePing}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        Test IPC Communication
      </button>

      {pingResult && (
        <p className="mt-4 text-green-600">
          IPC Result: {pingResult}
        </p>
      )}
    </div>
  )
}

export default Home
```

**验收标准**:
- ✅ React 应用成功渲染
- ✅ 布局显示正常
- ✅ 窗口控制按钮工作正常
- ✅ IPC 通信测试成功
- ✅ Tailwind 样式生效

---

#### Phase 5: 开发工具配置 (Day 4)

**目标**: 完善开发工具链

**任务清单**:

- [ ] **Task 5.1**: 配置 package.json 脚本
  ```json
  {
    "scripts": {
      "dev": "vite",
      "build": "tsc && vite build",
      "lint": "eslint src --ext .ts,.tsx",
      "format": "prettier --write \"src/**/*.{ts,tsx}\"",
      "type-check": "tsc --noEmit"
    }
  }
  ```

- [ ] **Task 5.2**: 配置 ESLint
  - 创建 `.eslintrc.js`
  - 配置 TypeScript 规则
  - 配置 React 规则

- [ ] **Task 5.3**: 配置 Prettier
  - 创建 `.prettierrc`
  - 配置代码格式规则
  - 配置 `.prettierignore`

- [ ] **Task 5.4**: 配置 Git
  - 创建 `.gitignore`
  - 忽略 `node_modules`
  - 忽略 `dist` 目录

- [ ] **Task 5.5**: 配置 VS Code
  - 创建 `.vscode/settings.json`
  - 配置自动格式化
  - 配置推荐扩展

**配置示例**:

```javascript
// .eslintrc.js
module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],
  rules: {
    '@typescript-eslint/no-unused-vars': 'warn',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    'react/react-in-jsx-scope': 'off',
  },
}
```

```json
// .prettierrc
{
  "semi": false,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 80
}
```

**验收标准**:
- ✅ `npm run dev` 成功启动
- ✅ `npm run lint` 检查通过
- ✅ `npm run format` 格式化成功
- ✅ `npm run type-check` 类型检查通过

---

#### Phase 6: 测试与优化 (Day 5)

**目标**: 测试所有功能并优化

**任务清单**:

- [ ] **Task 6.1**: 功能测试
  - 测试应用启动
  - 测试窗口控制
  - 测试 IPC 通信
  - 测试窗口状态持久化

- [ ] **Task 6.2**: 性能测试
  - 测量启动时间
  - 测量 IPC 延迟
  - 检查内存占用

- [ ] **Task 6.3**: 安全检查
  - 验证 `nodeIntegration` 已禁用
  - 验证 `contextIsolation` 已启用
  - 验证 API 暴露安全

- [ ] **Task 6.4**: 代码审查
  - 检查代码规范
  - 检查类型定义
  - 检查错误处理

- [ ] **Task 6.5**: 文档完善
  - 更新 README.md
  - 添加代码注释
  - 编写开发指南

- [ ] **Task 6.6**: 优化启动性能
  - 延迟加载非关键模块
  - 优化窗口创建流程
  - 使用 `ready-to-show` 事件

**测试清单**:

| 测试项 | 预期结果 | 实际结果 | 状态 |
|--------|----------|----------|------|
| 应用启动 | < 3秒 | | ⏳ |
| 窗口创建 | < 500ms | | ⏳ |
| IPC 通信 | < 100ms | | ⏳ |
| 窗口最小化 | 正常 | | ⏳ |
| 窗口最大化 | 正常 | | ⏳ |
| 窗口关闭 | 正常 | | ⏳ |
| 状态恢复 | 正常 | | ⏳ |
| HMR 刷新 | < 2秒 | | ⏳ |

**验收标准**:
- ✅ 所有功能测试通过
- ✅ 性能指标达标
- ✅ 安全检查通过
- ✅ 代码质量良好
- ✅ 文档完整

---

## 🏗️ 架构约束检查

### 通用约束

#### 代码质量
- [ ] 所有代码通过 TypeScript strict 模式检查
- [ ] 所有代码通过 ESLint 检查
- [ ] 所有代码符合 Prettier 格式规范
- [ ] 关键函数有清晰的注释
- [ ] 复杂逻辑有详细说明

#### 文档规范
- [ ] README.md 包含启动说明
- [ ] 关键模块有架构说明
- [ ] API 接口有类型定义
- [ ] 配置文件有注释说明

#### 安全规范
- [ ] 禁用 nodeIntegration
- [ ] 启用 contextIsolation
- [ ] 使用 contextBridge 暴露 API
- [ ] 验证所有 IPC 消息来源
- [ ] 不在渲染进程使用 Node.js API

#### 性能规范
- [ ] 应用启动时间 < 3秒
- [ ] 窗口创建时间 < 500ms
- [ ] IPC 通信延迟 < 100ms
- [ ] 使用 ready-to-show 避免白屏

### 项目特定约束

#### Electron 特定约束
- [ ] 主进程和渲染进程代码分离
- [ ] 使用 Preload 脚本作为桥梁
- [ ] 窗口状态正确持久化
- [ ] 开发模式支持热重载

#### TypeScript 约束
- [ ] 所有函数有明确类型定义
- [ ] 所有组件 Props 有接口定义
- [ ] 避免使用 any 类型
- [ ] IPC API 有完整类型定义

#### React 约束
- [ ] 使用函数组件 + Hooks
- [ ] 组件职责单一
- [ ] 避免不必要的重渲染
- [ ] 正确使用 useEffect 依赖

---

## 📊 技术风险

### 风险识别

#### 风险 1: Vite + Electron 集成问题

**风险等级**: 🟡 中等

**描述**:
Vite 和 Electron 的集成可能遇到路径解析、热重载等问题。

**缓解措施**:
- 使用成熟的 `vite-plugin-electron` 插件
- 参考官方示例配置
- 开发模式和生产模式分别处理路径

**应急方案**:
- 如果 Vite 集成困难，可临时使用 Webpack

#### 风险 2: IPC 通信类型安全

**风险等级**: 🟢 低

**描述**:
IPC 通信缺少类型检查，可能导致运行时错误。

**缓解措施**:
- 使用 TypeScript 定义完整的 API 接口
- 在 Preload 脚本中统一暴露 API
- 编写 IPC 通信测试

#### 风险 3: 窗口状态持久化失败

**风险等级**: 🟢 低

**描述**:
窗口位置可能超出屏幕范围，导致窗口不可见。

**缓解措施**:
- 验证保存的窗口位置是否在屏幕范围内
- 提供默认的居中位置
- 处理多显示器场景

---

## ✅ 验收标准

### 功能验收

#### AC1: 应用成功启动
```
Given 开发环境已配置完成
When 开发者运行 npm run dev
Then 应用窗口应该成功打开
And 显示 "Welcome to NewMD" 欢迎界面
And 开发者工具自动打开（开发模式）
```

#### AC2: 热重载功能
```
Given 应用正在开发模式运行
When 开发者修改渲染进程代码
Then 界面应该自动刷新显示最新内容
And 不需要重启整个应用
```

#### AC3: 窗口状态持久化
```
Given 用户调整了窗口大小和位置
When 用户关闭应用
And 重新打开应用
Then 窗口应该恢复到上次的大小和位置
```

#### AC4: IPC通信正常
```
Given 应用已启动
When 渲染进程调用 window.electronAPI.ping()
Then 应该收到主进程返回的 "pong" 响应
And 响应时间应该小于 100ms
```

#### AC5: 代码规范检查
```
Given 开发者编写了新代码
When 运行 npm run lint
Then 应该通过 ESLint 检查
And 代码格式符合 Prettier 规范
```

### 性能验收

- ✅ 应用启动时间 < 3秒
- ✅ 窗口创建时间 < 500ms
- ✅ IPC 通信延迟 < 100ms
- ✅ HMR 刷新时间 < 2秒

### 安全验收

- ✅ `nodeIntegration` 已禁用
- ✅ `contextIsolation` 已启用
- ✅ 使用 `contextBridge` 暴露 API
- ✅ 渲染进程无法直接访问 Node.js API

---

## 📚 参考资料

### 文档
- [Spec文档](spec.md) - 功能规格说明
- [技术决策](decisions.md) - 技术选型和架构设计
- [项目宪章](../../../.claude/commands/project.md) - 项目整体规范

### 技术资源
- [Electron 官方文档](https://www.electronjs.org/docs)
- [Vite 官方文档](https://vitejs.dev/)
- [vite-plugin-electron](https://github.com/electron-vite/vite-plugin-electron)
- [Electron 安全最佳实践](https://www.electronjs.org/docs/latest/tutorial/security)

### 示例项目
- [electron-vite-react](https://github.com/electron-vite/electron-vite-react)
- [electron-react-boilerplate](https://github.com/electron-react-boilerplate/electron-react-boilerplate)

---

## 📝 实施记录

### 开发日志

| 日期 | 阶段 | 完成任务 | 备注 |
|------|------|----------|------|
| 2026-02-01 | Phase 0 | Plan创建 | 初始规划完成 |
| | | | |

### 问题记录

| 问题 | 影响 | 解决方案 | 状态 |
|------|------|----------|------|
| | | | |

---

**创建日期**: 2026-02-01
**最后更新**: 2026-02-01
**负责人**: Development Team
**状态**: 📋 待实施
