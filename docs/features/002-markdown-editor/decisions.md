# Sprint 2: Markdown编辑器 - 技术决策

## 技术选型

### 编辑器库选择

#### ADR-004: 使用 @uiw/react-md-editor

**状态**: ✅ 已采纳

**背景**:
- 需要功能完整的 Markdown 编辑器
- 需要支持双栏编辑和实时预览
- 需要良好的 TypeScript 支持

**决策**:
选择 `@uiw/react-md-editor` 作为 Markdown 编辑器库。

**理由**:
- ✅ 开箱即用的双栏编辑功能
- ✅ 支持实时预览
- ✅ 基于 React，与项目技术栈匹配
- ✅ TypeScript 支持良好
- ✅ 活跃维护，社区认可度高
- ✅ 支持自定义主题

**替代方案**:
- `react-markdown`: 只支持渲染，不支持编辑
- `@milkdown/core`: 功能强大但配置复杂
- `toast-ui/editor`: 功能完整但包体积大

**实现**:
```bash
npm install @uiw/react-md-editor
```

```tsx
import MDEditor from '@uiw/react-md-editor'

function Editor() {
  const [value, setValue] = useState('')

  return (
    <MDEditor
      value={value}
      onChange={setValue}
      preview="edit"  // 双栏模式
    />
  )
}
```

---

### 文件存储方案

#### ADR-005: 使用 Node.js fs 模块直接操作文件

**状态**: ✅ 已采纳

**背景**:
- 需要存储 Markdown 文件
- 需要支持 CRUD 操作
- 需要考虑性能和可靠性

**决策**:
使用 Node.js 原生 `fs/promises` 模块直接操作文件系统。

**理由**:
- ✅ 无额外依赖
- ✅ 性能最优
- ✅ 完全控制文件操作
- ✅ 适合文本文件存储

**存储结构**:
```
notes/
├── 2026-02-01_15-30-45.md
├── 2026-02-01_16-20-30.md
└── ...
```

**实现**:
```typescript
import { readFile, writeFile, readdir, stat } from 'fs/promises'
import path from 'path'

class NoteService {
  private notesDir: string

  async saveNote(content: string, filename?: string): Promise<string> {
    const name = filename || this.generateFilename()
    const filepath = path.join(this.notesDir, name)
    await writeFile(filepath, content, 'utf-8')
    return name
  }

  async readNote(filename: string): Promise<string> {
    const filepath = path.join(this.notesDir, filename)
    return readFile(filepath, 'utf-8')
  }

  private generateFilename(): string {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}-${String(now.getMinutes()).padStart(2,'0')}-${String(now.getSeconds()).padStart(2,'0')}.md`
  }
}
```

---

### 自动保存策略

#### ADR-006: 防抖 + 定时双重保存策略

**状态**: ✅ 已采纳

**背景**:
- 需要确保数据不丢失
- 需要平衡性能和实时性
- 需要给用户提供保存反馈

**决策**:
采用防抖保存（2秒）+ 定时保存（30秒）的双重策略。

**理由**:
- ✅ 防抖：用户停止输入后快速保存，避免频繁写入
- ✅ 定时：确保长时间编辑时数据定期保存
- ✅ 手动：用户习惯 Ctrl+S，必须支持

**实现**:
```typescript
class AutoSaveManager {
  private debounceTimer: NodeJS.Timeout | null = null
  private intervalTimer: NodeJS.Timeout | null = null
  private lastSavedContent: string = ''

  start(content: string, onSave: (content: string) => void) {
    // 防抖保存
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = setTimeout(() => {
      if (content !== this.lastSavedContent) {
        onSave(content)
        this.lastSavedContent = content
      }
    }, 2000)
  }

  startInterval(content: string, onSave: (content: string) => void) {
    // 定时保存
    this.intervalTimer = setInterval(() => {
      if (content !== this.lastSavedContent) {
        onSave(content)
        this.lastSavedContent = content
      }
    }, 30000)
  }

  stop() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    if (this.intervalTimer) clearInterval(this.intervalTimer)
  }
}
```

---

## 架构设计

### 模块划分

```
Editor Feature
├── EditorWindow         # 编辑器窗口创建
├── EditorService        # 文件操作服务
├── AutoSaveManager      # 自动保存管理
├── useEditor            # React Hook
└── EditorPage           # 页面组件
```

### 数据流

```
User Input
    ↓
MDEditor (React State)
    ↓
AutoSaveManager (防抖/定时)
    ↓
EditorService (IPC)
    ↓
Main Process (fs/promises)
    ↓
File System (notes/)
```

### IPC 接口扩展

```typescript
// 新增的 IPC 接口
interface ElectronAPI {
  // 原有接口
  ping: () => Promise<string>
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void

  // 新增接口
  createNote: () => Promise<string>           // 创建新笔记
  saveNote: (filename: string, content: string) => Promise<void>
  readNote: (filename: string) => Promise<string>
  listNotes: () => Promise<NoteInfo[]>
}
```

### 组件架构

```
EditorPage
├── Header (标题栏 + 保存状态)
├── MDEditor (编辑器核心)
└── Footer (字数统计 + 时间)
```

---

## 样式设计

### 编辑器主题

- 使用 MDEditor 默认主题
- 适配 TailwindCSS 配色
- 支持深色模式（后续 Sprint）

### 布局

```
┌─────────────────────────────────────┐
│ 标题栏                   [保存状态]  │
├─────────────────────────────────────┤
│                                     │
│       Markdown 编辑器               │
│       (双栏：编辑 + 预览)            │
│                                     │
├─────────────────────────────────────┤
│ 字数: 1234 | 最后保存: 15:30:45     │
└─────────────────────────────────────┘
```

---

**创建日期**: 2026-02-01
**最后更新**: 2026-02-01
**维护者**: Development Team
