# Sprint 1: Electron框架搭建 - 技术决策与架构设计

## 技术决策

### 决策概述

本文档记录 Electron 框架搭建过程中的关键技术决策和架构设计。

### 核心技术栈

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| Electron | latest | 成熟的跨平台桌面应用框架，社区活跃 |
| Vite | ^5.0.0 | 快速的开发服务器，优秀的 HMR 支持 |
| React | ^18.2.0 | 组件化开发，生态丰富 |
| TypeScript | ^5.0.0 | 类型安全，提升代码质量 |
| TailwindCSS | ^3.4.0 | 快速构建 UI，原子化 CSS |

### 决策记录

#### ADR-001: 使用 Vite 作为构建工具

**状态**: ✅ 已采纳

**背景**:
- 需要快速的开发体验
- 需要支持 Electron 的特殊构建需求
- 需要良好的 TypeScript 支持

**决策**:
选择 Vite 作为构建工具，使用 `vite-plugin-electron` 插件。

**理由**:
- ⚡ 极快的冷启动速度
- 🔥 优秀的 HMR 体验
- 📦 开箱即用的 TypeScript 支持
- 🔌 丰富的插件生态
- 📝 配置简单直观

**替代方案**:
- Webpack: 配置复杂，构建速度慢
- esbuild: 生态不够成熟

#### ADR-002: 进程通信使用 contextBridge

**状态**: ✅ 已采纳

**背景**:
- 需要安全的主进程与渲染进程通信
- 必须遵循 Electron 安全最佳实践
- 需要类型安全的 API

**决策**:
使用 contextBridge + preload 脚本暴露安全的 IPC API。

**理由**:
- 🔒 符合 Electron 安全最佳实践
- 🛡️ 隔离主进程和渲染进程
- 📘 TypeScript 类型支持
- 🎯 精确控制暴露的 API

**实现方式**:
```typescript
// preload/index.ts
contextBridge.exposeInMainWorld('electronAPI', {
  ping: () => ipcRenderer.invoke('ping'),
  // 其他安全 API
})
```

#### ADR-003: 窗口状态使用 electron-store 持久化

**状态**: ✅ 已采纳

**背景**:
- 需要保存窗口位置、大小等状态
- 需要简单可靠的本地存储方案

**决策**:
使用 `electron-store` 库管理应用配置和窗口状态。

**理由**:
- 💾 自动持久化到本地文件
- 🔄 支持默认值和数据迁移
- 🎯 专为 Electron 设计
- 📦 轻量级，无额外依赖

**存储内容**:
```typescript
interface AppConfig {
  windowBounds: {
    x: number
    y: number
    width: number
    height: number
  }
  windowMaximized: boolean
  // 其他配置
}
```

---

## 架构设计

### 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                  NewMD Electron App                      │
│                                                          │
│  ┌────────────────────────────────────────────────────┐ │
│  │           Renderer Process (React)                 │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │ │
│  │  │   App    │  │  Router  │  │   Components     │ │ │
│  │  └────┬─────┘  └────┬─────┘  └────────┬─────────┘ │ │
│  │       │             │                  │           │ │
│  │       └─────────────┴──────────────────┘           │ │
│  │                     │                              │ │
│  │              window.electronAPI                    │ │
│  └─────────────────────┼──────────────────────────────┘ │
│                        │                                │
│  ┌─────────────────────┼──────────────────────────────┐ │
│  │              Preload Script                        │ │
│  │         (contextBridge + ipcRenderer)              │ │
│  └─────────────────────┼──────────────────────────────┘ │
│                        │                                │
│  ┌─────────────────────┼──────────────────────────────┐ │
│  │            Main Process (Electron)                 │ │
│  │  ┌──────────┐  ┌───┴──────┐  ┌──────────────────┐ │ │
│  │  │   App    │  │   IPC    │  │  Window Manager  │ │ │
│  │  │LifeCycle │  │ Handlers │  │                  │ │ │
│  │  └──────────┘  └──────────┘  └──────────────────┘ │ │
│  │       │             │                  │           │ │
│  │       └─────────────┴──────────────────┘           │ │
│  │                     │                              │ │
│  │              electron-store                        │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### 目录结构设计

```
src/
├── main/                      # 主进程
│   ├── index.ts              # 主入口
│   ├── window-manager.ts     # 窗口管理器
│   ├── ipc-handlers/         # IPC 处理器
│   │   └── index.ts
│   └── config/               # 配置管理
│       └── store.ts
│
├── renderer/                  # 渲染进程
│   ├── src/
│   │   ├── App.tsx           # 根组件
│   │   ├── main.tsx          # 入口文件
│   │   ├── components/       # 公共组件
│   │   │   └── Layout.tsx
│   │   ├── pages/            # 页面组件
│   │   │   └── Home.tsx
│   │   └── styles/           # 样式文件
│   │       └── index.css
│   ├── index.html            # HTML 模板
│   └── vite.config.ts        # Vite 配置
│
├── preload/                   # 预加载脚本
│   ├── index.ts              # Preload 入口
│   └── types.d.ts            # API 类型定义
│
└── shared/                    # 共享代码
    ├── constants.ts          # 常量定义
    └── types.ts              # 共享类型
```

### 模块划分

#### 1. 主进程模块

**window-manager.ts** - 窗口管理器
```typescript
class WindowManager {
  private mainWindow: BrowserWindow | null = null
  private store: Store<AppConfig>

  createMainWindow(): void
  restoreWindowBounds(): void
  saveWindowBounds(): void
  setupWindowEvents(): void
}
```

**ipc-handlers/index.ts** - IPC 处理器
```typescript
// 注册所有 IPC 处理器
export function registerIPCHandlers(): void {
  ipcMain.handle('ping', handlePing)
  // 其他处理器
}
```

**config/store.ts** - 配置存储
```typescript
import Store from 'electron-store'

interface AppConfig {
  windowBounds: WindowBounds
  windowMaximized: boolean
}

export const store = new Store<AppConfig>({
  defaults: {
    windowBounds: { x: 0, y: 0, width: 1200, height: 800 },
    windowMaximized: false
  }
})
```

#### 2. 渲染进程模块

**App.tsx** - 根组件
```typescript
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
```

**components/Layout.tsx** - 布局组件
```typescript
interface LayoutProps {
  children: React.ReactNode
}

function Layout({ children }: LayoutProps) {
  return (
    <div className="flex h-screen">
      {/* 顶栏 */}
      <header className="h-12 bg-gray-800">
        <h1>NewMD</h1>
      </header>

      {/* 内容区 */}
      <main className="flex-1">
        {children}
      </main>
    </div>
  )
}
```

#### 3. Preload 模块

**preload/index.ts**
```typescript
import { contextBridge, ipcRenderer } from 'electron'

// 暴露安全的 API
contextBridge.exposeInMainWorld('electronAPI', {
  // 基础通信
  ping: () => ipcRenderer.invoke('ping'),

  // 窗口控制
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
})
```

**preload/types.d.ts** - 类型定义
```typescript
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

### 数据流设计

#### 启动流程

```
1. main/index.ts 启动
   ↓
2. 创建 WindowManager 实例
   ↓
3. 注册 IPC 处理器
   ↓
4. 创建主窗口
   ↓
5. 加载 preload 脚本
   ↓
6. 加载渲染进程 (Vite dev server)
   ↓
7. 渲染进程初始化 React 应用
   ↓
8. 应用就绪
```

#### IPC 通信流程

```
Renderer Process                Preload                Main Process
      │                           │                         │
      │  window.electronAPI.ping()│                         │
      ├──────────────────────────>│                         │
      │                           │  ipcRenderer.invoke()   │
      │                           ├────────────────────────>│
      │                           │                         │
      │                           │                    handlePing()
      │                           │                         │
      │                           │  <─────────────────────┤
      │  <────────────────────────┤      return 'pong'      │
      │      Promise<'pong'>      │                         │
```

### 配置文件设计

#### vite.config.ts (主进程)
```typescript
import { defineConfig } from 'vite'
import electron from 'vite-plugin-electron'

export default defineConfig({
  plugins: [
    electron({
      entry: 'src/main/index.ts',
      vite: {
        build: {
          outDir: 'dist-electron/main'
        }
      }
    }),
    electron({
      entry: 'src/preload/index.ts',
      vite: {
        build: {
          outDir: 'dist-electron/preload'
        }
      }
    })
  ]
})
```

#### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020", "DOM"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx"
  }
}
```

### 安全设计

#### 安全配置清单

- ✅ `nodeIntegration: false` - 禁用 Node.js 集成
- ✅ `contextIsolation: true` - 启用上下文隔离
- ✅ `sandbox: true` - 启用沙箱模式
- ✅ 使用 `contextBridge` 暴露 API
- ✅ 验证所有 IPC 消息来源
- ✅ 不在渲染进程直接使用 Node.js API

#### BrowserWindow 安全配置

```typescript
const mainWindow = new BrowserWindow({
  webPreferences: {
    nodeIntegration: false,        // 禁用
    contextIsolation: true,        // 启用
    sandbox: true,                 // 启用
    preload: path.join(__dirname, 'preload.js')
  }
})
```

### 性能优化

#### 启动优化
- 延迟加载非关键模块
- 使用 `ready-to-show` 事件避免白屏
- 预加载常用资源

#### 开发体验优化
- Vite HMR 快速刷新
- 开发模式自动打开 DevTools
- 错误边界捕获渲染错误

---

**创建日期**: 2026-02-01
**最后更新**: 2026-02-01
**维护者**: Development Team
