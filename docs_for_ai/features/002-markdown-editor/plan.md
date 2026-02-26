# Sprint 2: Markdown编辑器 - 实施计划

## 实施概述

**功能**: 实现 Markdown 笔记编辑器，支持双栏编辑、实时预览、自动保存
**技术栈**: React + @uiw/react-md-editor + Node.js fs
**预计工期**: 1周 (5个工作日)
**优先级**: P0 (最高)

---

## 实施阶段

### Phase 1: 依赖安装和配置 (Day 1)

**目标**: 安装编辑器库，配置项目

**任务清单**:

- [ ] **Task 1.1**: 安装 @uiw/react-md-editor
  ```bash
  npm install @uiw/react-md-editor
  ```

- [ ] **Task 1.2**: 安装代码高亮依赖
  ```bash
  npm install rehype-prism-plus
  ```

- [ ] **Task 1.3**: 创建编辑器目录结构
  ```
  src/
  ├── main/
  │   └── services/
  │       └── note-service.ts    # 文件操作服务
  ├── renderer/
  │   └── src/
  │       ├── pages/
  │       │   └── Editor.tsx     # 编辑器页面
  │       ├── hooks/
  │       │   └── useAutoSave.ts # 自动保存Hook
  │       └── components/
  │           └── EditorHeader.tsx # 编辑器头部
  ```

- [ ] **Task 1.4**: 更新 IPC 类型定义
  - 在 `src/preload/types.d.ts` 中添加新的 IPC 接口

**验收标准**:
- ✅ 依赖安装成功
- ✅ 目录结构创建完成
- ✅ TypeScript 编译无错误

---

### Phase 2: 后端服务开发 (Day 1-2)

**目标**: 实现主进程的文件操作服务

**任务清单**:

- [ ] **Task 2.1**: 创建 NoteService 类
  ```typescript
  // src/main/services/note-service.ts
  export class NoteService {
    private notesDir: string

    constructor() {
      this.notesDir = path.join(app.getPath('userData'), 'notes')
      this.ensureNotesDir()
    }

    async saveNote(content: string, filename?: string): Promise<string>
    async readNote(filename: string): Promise<string>
    async listNotes(): Promise<NoteInfo[]>
    generateFilename(): string
  }
  ```

- [ ] **Task 2.2**: 创建 IPC 处理器
  ```typescript
  // src/main/ipc/note-handlers.ts
  export function registerNoteHandlers() {
    ipcMain.handle('note:create', handleCreateNote)
    ipcMain.handle('note:save', handleSaveNote)
    ipcMain.handle('note:read', handleReadNote)
    ipcMain.handle('note:list', handleListNotes)
  }
  ```

- [ ] **Task 2.3**: 更新 Preload 脚本
  ```typescript
  // src/preload/index.ts
  contextBridge.exposeInMainWorld('electronAPI', {
    // ... 原有接口
    createNote: () => ipcRenderer.invoke('note:create'),
    saveNote: (filename: string, content: string) =>
      ipcRenderer.invoke('note:save', filename, content),
    readNote: (filename: string) =>
      ipcRenderer.invoke('note:read', filename),
    listNotes: () => ipcRenderer.invoke('note:list'),
  })
  ```

- [ ] **Task 2.4**: 更新 WindowManager
  - 添加编辑器窗口创建方法
  - 传递 noteId 参数

**代码示例**:

```typescript
// src/main/services/note-service.ts
import { readFile, writeFile, mkdir, readdir, stat } from 'fs/promises'
import path from 'path'
import { app } from 'electron'

export interface NoteInfo {
  filename: string
  title: string
  updatedAt: Date
  size: number
}

export class NoteService {
  private notesDir: string

  constructor() {
    this.notesDir = path.join(app.getPath('userData'), 'notes')
  }

  private async ensureNotesDir(): Promise<void> {
    try {
      await mkdir(this.notesDir, { recursive: true })
    } catch (error) {
      console.error('Failed to create notes directory:', error)
    }
  }

  generateFilename(): string {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hour = String(now.getHours()).padStart(2, '0')
    const minute = String(now.getMinutes()).padStart(2, '0')
    const second = String(now.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day}_${hour}-${minute}-${second}.md`
  }

  async saveNote(content: string, filename?: string): Promise<string> {
    await this.ensureNotesDir()
    const name = filename || this.generateFilename()
    const filepath = path.join(this.notesDir, name)
    await writeFile(filepath, content, 'utf-8')
    return name
  }

  async readNote(filename: string): Promise<string> {
    const filepath = path.join(this.notesDir, filename)
    return readFile(filepath, 'utf-8')
  }

  async listNotes(): Promise<NoteInfo[]> {
    await this.ensureNotesDir()
    const files = await readdir(this.notesDir)
    const notes: NoteInfo[] = []

    for (const filename of files) {
      if (filename.endsWith('.md')) {
        const filepath = path.join(this.notesDir, filename)
        const stats = await stat(filepath)
        notes.push({
          filename,
          title: filename.replace('.md', ''),
          updatedAt: stats.mtime,
          size: stats.size,
        })
      }
    }

    return notes.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  }
}
```

**验收标准**:
- ✅ NoteService 所有方法正常工作
- ✅ IPC 通信正常
- ✅ 文件正确保存到 notes/ 目录

---

### Phase 3: 编辑器页面开发 (Day 2-3)

**目标**: 实现编辑器页面组件

**任务清单**:

- [ ] **Task 3.1**: 创建 Editor 页面
  ```tsx
  // src/renderer/src/pages/Editor.tsx
  import MDEditor from '@uiw/react-md-editor'

  export function Editor() {
    const [value, setValue] = useState('')
    const [filename, setFilename] = useState('')
    const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved')

    // 实现编辑逻辑

    return (
      <div className="flex flex-col h-screen">
        <EditorHeader filename={filename} saveStatus={saveStatus} />
        <MDEditor
          value={value}
          onChange={setValue}
          height="100%"
          preview="edit"
        />
        <EditorFooter wordCount={value.length} />
      </div>
    )
  }
  ```

- [ ] **Task 3.2**: 创建 EditorHeader 组件
  - 显示文件名
  - 显示保存状态
  - 关闭按钮

- [ ] **Task 3.3**: 创建 EditorFooter 组件
  - 字数统计
  - 最后保存时间

- [ ] **Task 3.4**: 配置编辑器样式
  - 适配 TailwindCSS
  - 设置合适的字体大小
  - 配置代码高亮

**验收标准**:
- ✅ 编辑器页面正常显示
- ✅ 双栏编辑功能正常
- ✅ 样式美观统一

---

### Phase 4: 自动保存功能 (Day 3-4)

**目标**: 实现自动保存机制

**任务清单**:

- [ ] **Task 4.1**: 创建 useAutoSave Hook
  ```typescript
  // src/renderer/src/hooks/useAutoSave.ts
  import { useEffect, useRef, useCallback } from 'react'

  export function useAutoSave(
    content: string,
    filename: string | null,
    onSave: (content: string, filename?: string) => Promise<string>
  ) {
    const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved')
    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    const lastSavedRef = useRef<string>('')

    const triggerSave = useCallback(async () => {
      if (content === lastSavedRef.current) return

      setSaveStatus('saving')
      try {
        const newFilename = await onSave(content, filename || undefined)
        lastSavedRef.current = content
        setSaveStatus('saved')
        return newFilename
      } catch (error) {
        setSaveStatus('unsaved')
        console.error('Save failed:', error)
      }
    }, [content, filename, onSave])

    useEffect(() => {
      if (content !== lastSavedRef.current) {
        setSaveStatus('unsaved')
      }

      // 防抖保存
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        triggerSave()
      }, 2000)

      return () => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
      }
    }, [content, triggerSave])

    // 定时保存
    useEffect(() => {
      const interval = setInterval(() => {
        triggerSave()
      }, 30000)

      return () => clearInterval(interval)
    }, [triggerSave])

    return { saveStatus, triggerSave }
  }
  ```

- [ ] **Task 4.2**: 实现手动保存快捷键
  ```typescript
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        triggerSave()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [triggerSave])
  ```

- [ ] **Task 4.3**: 实现窗口关闭前保存
  ```typescript
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (saveStatus === 'unsaved') {
        triggerSave()
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [saveStatus, triggerSave])
  ```

**验收标准**:
- ✅ 停止输入 2 秒后自动保存
- ✅ 每 30 秒定时保存
- ✅ Ctrl+S 手动保存
- ✅ 关闭窗口前保存
- ✅ 保存状态正确显示

---

### Phase 5: 集成到主应用 (Day 4)

**目标**: 集成到看板主界面

**任务清单**:

- [ ] **Task 5.1**: 更新主界面
  - 添加"新建笔记"按钮
  - 调用 `window.electronAPI.createNote()`

- [ ] **Task 5.2**: 配置路由
  ```tsx
  // App.tsx
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/editor/:noteId" element={<Editor />} />
  </Routes>
  ```

- [ ] **Task 5.3**: 更新 WindowManager
  - 加载编辑器页面路由
  - 传递 noteId 参数

- [ ] **Task 5.4**: 测试完整流程
  - 从主界面新建笔记
  - 编辑内容
  - 自动保存
  - 关闭窗口

**验收标准**:
- ✅ 可以从主界面创建新笔记
- ✅ 编辑器窗口正确打开
- ✅ 完整编辑流程正常

---

### Phase 6: 测试与优化 (Day 5)

**目标**: 全面测试和性能优化

**任务清单**:

- [ ] **Task 6.1**: 功能测试
  - 新建笔记测试
  - 编辑功能测试
  - 自动保存测试
  - 文件命名测试

- [ ] **Task 6.2**: 性能测试
  - 大文件编辑性能
  - 启动时间测试
  - 内存占用检查

- [ ] **Task 6.3**: 边界测试
  - 空内容保存
  - 特殊字符处理
  - 文件权限错误

- [ ] **Task 6.4**: 用户体验优化
  - 添加加载状态
  - 错误提示优化
  - 快捷键提示

**测试清单**:

| 测试项 | 预期结果 | 状态 |
|--------|----------|------|
| 新建笔记 | 打开编辑器窗口 | ⏳ |
| 输入内容 | 实时预览更新 | ⏳ |
| 停止输入2秒 | 自动保存 | ⏳ |
| Ctrl+S | 立即保存 | ⏳ |
| 文件命名 | YYYY-MM-DD_HH-MM-SS.md | ⏳ |
| 代码高亮 | 正确显示 | ⏳ |
| 窗口关闭 | 保存未保存内容 | ⏳ |

---

## 架构约束检查

### 通用约束

- [ ] TypeScript strict 模式检查
- [ ] ESLint 代码规范
- [ ] 错误处理完善
- [ ] 注释清晰

### 项目特定约束

- [ ] IPC 类型定义完整
- [ ] 文件路径安全验证
- [ ] 资源正确清理

### Electron 约束

- [ ] 主进程不暴露危险 API
- [ ] Preload 脚本安全
- [ ] 渲染进程无 Node.js API

---

## 技术风险

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| MDEditor 性能问题 | 🟡 中 | 测试大文件编辑 |
| 文件权限错误 | 🟡 中 | 添加错误处理 |
| 多窗口同步问题 | 🟢 低 | 每个窗口独立状态 |

---

## 验收标准

### AC1: 新建笔记 ✅
Given 用户在看板主界面
When 点击"新建笔记"按钮
Then 打开编辑器窗口，文件名为时间戳格式

### AC2: 双栏编辑 ✅
Given 编辑器已打开
When 输入 Markdown 文本
Then 右侧实时渲染预览

### AC3: 自动保存 ✅
Given 正在编辑笔记
When 停止输入 2 秒后
Then 自动保存到文件

### AC4: 手动保存 ✅
Given 正在编辑笔记
When 按 Ctrl+S
Then 立即保存

---

## 产出文档

```
docs/features/002-markdown-editor/
├── README.md          # 功能索引
├── spec.md            # 功能规格
├── decisions.md       # 技术决策
└── plan.md            # 实施计划
```

---

**创建日期**: 2026-02-01
**最后更新**: 2026-02-01
**状态**: 📋 待实施
