# 001 - Electron框架搭建

## 📋 功能概述

搭建 NewMD 应用的 Electron 基础框架，包括项目结构初始化、主进程窗口管理、渲染进程基础、IPC通信机制和开发环境配置。

**Sprint**: Sprint 1 (Week 1)
**优先级**: P0 (最高)
**状态**: 📋 待实施
**预计工期**: 1周 (5个工作日)

---

## 📂 文档索引

| 文档 | 说明 | 状态 |
|------|------|------|
| [spec.md](spec.md) | 功能规格说明 | ✅ 完成 |
| [decisions.md](decisions.md) | 技术决策与架构设计 | ✅ 完成 |
| [plan.md](plan.md) | 详细实施计划 | ✅ 完成 |

---

## 🎯 核心目标

### 交付物

1. ✅ 完整的 Electron 项目结构
2. ✅ 可运行的主窗口应用
3. ✅ 安全的 IPC 通信机制
4. ✅ 配置完善的开发环境
5. ✅ 基础 UI 布局框架

### 验收标准

- ✅ 运行 `npm run dev` 成功启动应用
- ✅ 显示 "Welcome to NewMD" 欢迎界面
- ✅ 窗口控制按钮（最小化、最大化、关闭）正常工作
- ✅ IPC 通信测试成功（ping/pong）
- ✅ 窗口状态正确持久化
- ✅ 代码通过 ESLint 和 TypeScript 检查

---

## 🛠️ 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Electron | latest | 桌面应用框架 |
| Vite | ^5.0.0 | 构建工具 |
| React | ^18.2.0 | UI 框架 |
| TypeScript | ^5.0.0 | 类型安全 |
| TailwindCSS | ^3.4.0 | 样式方案 |
| electron-store | ^8.1.0 | 配置存储 |

---

## 📊 实施阶段

### Phase 1: 项目初始化 (Day 1)
- 安装依赖
- 创建目录结构
- 配置 TypeScript、Vite、TailwindCSS
- 配置 ESLint + Prettier

### Phase 2: 主进程开发 (Day 2)
- 创建主进程入口
- 实现窗口管理器
- 实现配置存储
- 实现窗口状态持久化

### Phase 3: Preload 脚本开发 (Day 2)
- 创建 Preload 入口
- 定义 API 类型
- 实现 IPC 处理器

### Phase 4: 渲染进程开发 (Day 3)
- 创建 React 应用
- 实现布局组件
- 创建首页
- 测试 IPC 通信

### Phase 5: 开发工具配置 (Day 4)
- 配置 npm 脚本
- 配置 ESLint + Prettier
- 配置 Git
- 配置 VS Code

### Phase 6: 测试与优化 (Day 5)
- 功能测试
- 性能测试
- 安全检查
- 代码审查
- 文档完善

---

## 🔍 关键决策

### ADR-001: 使用 Vite 作为构建工具
- **理由**: 快速的开发体验，优秀的 HMR 支持
- **状态**: ✅ 已采纳

### ADR-002: 进程通信使用 contextBridge
- **理由**: 符合 Electron 安全最佳实践
- **状态**: ✅ 已采纳

### ADR-003: 窗口状态使用 electron-store 持久化
- **理由**: 简单可靠的本地存储方案
- **状态**: ✅ 已采纳

详见 [decisions.md](decisions.md)

---

## ⚠️ 技术风险

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| Vite + Electron 集成问题 | 🟡 中等 | 使用成熟插件，参考官方示例 |
| IPC 通信类型安全 | 🟢 低 | 完整的 TypeScript 类型定义 |
| 窗口状态持久化失败 | 🟢 低 | 验证位置有效性，提供默认值 |

---

## 📚 参考资料

### 项目文档
- [项目宪章](../../../.claude/commands/project.md)
- [项目进度](../../../docs/PROGRESS.md)

### 技术文档
- [Electron 官方文档](https://www.electronjs.org/docs)
- [Vite 官方文档](https://vitejs.dev/)
- [Electron 安全最佳实践](https://www.electronjs.org/docs/latest/tutorial/security)

### 示例项目
- [electron-vite-react](https://github.com/electron-vite/electron-vite-react)
- [electron-react-boilerplate](https://github.com/electron-react-boilerplate/electron-react-boilerplate)

---

## 📝 快速开始

### 查看详细规划

```bash
# 查看功能规格
cat docs/features/001-electron-framework/spec.md

# 查看技术决策
cat docs/features/001-electron-framework/decisions.md

# 查看实施计划
cat docs/features/001-electron-framework/plan.md
```

### 开始实施

```bash
# 使用 development skill 开始开发
/development --feature 001

# 或使用 git worktree 创建开发分支
/using-git-worktrees
```

---

**创建日期**: 2026-02-01
**最后更新**: 2026-02-01
**负责人**: Development Team
