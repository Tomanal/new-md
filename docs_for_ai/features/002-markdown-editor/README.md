# 002 - Markdown编辑器

## 功能概述

实现一个功能完整的 Markdown 笔记编辑器，支持双栏编辑、实时预览、自动保存、独立窗口编辑等功能。

**Sprint**: Sprint 2 (Week 2)
**优先级**: P0 (最高)
**状态**: 📋 规划中
**预计工期**: 1周 (5个工作日)

---

## 文档索引

| 文档 | 说明 | 状态 |
|------|------|------|
| [spec.md](spec.md) | 功能规格说明 | ✅ 完成 |
| [decisions.md](decisions.md) | 技术决策与架构设计 | ✅ 完成 |
| [plan.md](plan.md) | 详细实施计划 | ✅ 完成 |

---

## 核心目标

### 交付物

1. ✅ Markdown 双栏编辑器（编辑 + 预览）
2. ✅ 自动保存机制（防抖 + 定时）
3. ✅ 文件命名规范（时间戳格式）
4. ✅ 独立窗口编辑
5. ✅ 代码高亮支持

### 验收标准

- ✅ 点击"新建笔记"打开编辑器窗口
- ✅ 文件名为 `YYYY-MM-DD_HH-MM-SS.md` 格式
- ✅ 左侧编辑，右侧实时预览
- ✅ 停止输入 2 秒后自动保存
- ✅ Ctrl+S 手动保存
- ✅ 窗口关闭前自动保存

---

## 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| @uiw/react-md-editor | latest | Markdown 编辑器 |
| rehype-prism-plus | latest | 代码高亮 |
| Node.js fs/promises | built-in | 文件操作 |
| React Hooks | ^18.2.0 | 状态管理 |

---

## 实施阶段

### Phase 1: 依赖安装和配置 (Day 1)
- 安装 @uiw/react-md-editor
- 安装代码高亮依赖
- 创建目录结构
- 更新 IPC 类型定义

### Phase 2: 后端服务开发 (Day 1-2)
- 创建 NoteService 类
- 实现文件 CRUD 操作
- 创建 IPC 处理器
- 更新 Preload 脚本

### Phase 3: 编辑器页面开发 (Day 2-3)
- 创建 Editor 页面
- 集成 MDEditor 组件
- 创建 Header 和 Footer 组件
- 配置编辑器样式

### Phase 4: 自动保存功能 (Day 3-4)
- 实现 useAutoSave Hook
- 防抖保存（2秒）
- 定时保存（30秒）
- 手动保存快捷键（Ctrl+S）

### Phase 5: 集成到主应用 (Day 4)
- 更新主界面添加"新建笔记"按钮
- 配置 React Router
- 更新 WindowManager
- 测试完整流程

### Phase 6: 测试与优化 (Day 5)
- 功能测试
- 性能测试
- 边界测试
- 用户体验优化

---

## 关键决策

### ADR-004: 使用 @uiw/react-md-editor
- **理由**: 开箱即用的双栏编辑，TypeScript 支持好
- **状态**: ✅ 已采纳

### ADR-005: 使用 Node.js fs 模块
- **理由**: 无额外依赖，性能最优
- **状态**: ✅ 已采纳

### ADR-006: 防抖 + 定时双重保存
- **理由**: 平衡性能和实时性
- **状态**: ✅ 已采纳

---

## 架构设计

### 模块划分

```
Editor Feature
├── NoteService          # 文件操作服务
├── EditorPage           # 编辑器页面
├── EditorHeader         # 编辑器头部
├── EditorFooter         # 编辑器底部
├── useAutoSave          # 自动保存 Hook
└── note-handlers        # IPC 处理器
```

### IPC 接口

```typescript
// 新增接口
createNote: () => Promise<string>
saveNote: (filename: string, content: string) => Promise<void>
readNote: (filename: string) => Promise<string>
listNotes: () => Promise<NoteInfo[]>
```

---

## ⚠️ 技术风险

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| MDEditor 性能问题 | 🟡 中 | 测试大文件编辑 |
| 文件权限错误 | 🟡 中 | 添加错误处理 |
| 多窗口同步问题 | 🟢 低 | 每个窗口独立状态 |

---

## 📚 参考资料

### 项目文档
- [项目宪章](../../../.claude/commands/project.md)
- [项目进度](../../../docs/PROGRESS.md)
- [Sprint 1 文档](../001-electron-framework/)

### 技术资源
- [@uiw/react-md-editor](https://github.com/uiwjs/react-md-editor)
- [React Markdown](https://github.com/remarkjs/react-markdown)
- [Electron IPC](https://www.electronjs.org/docs/latest/tutorial/ipc)

---

## 🚀 快速开始

### 查看详细规划

```bash
# 查看功能规格
cat docs/features/002-markdown-editor/spec.md

# 查看技术决策
cat docs/features/002-markdown-editor/decisions.md

# 查看实施计划
cat docs/features/002-markdown-editor/plan.md
```

### 开始实施

```bash
# 使用 development skill 开始开发
/development --feature 002
```

---

**创建日期**: 2026-02-01
**最后更新**: 2026-02-01
**负责人**: Development Team
