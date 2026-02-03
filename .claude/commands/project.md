# NewMD - 智能看板笔记应用 项目宪章

**版本**: v1.0
**创建日期**: 2026-02-01
**项目类型**: Electron桌面应用

---

## §1. 项目概述

### §1.1 项目名称

NewMD - 智能看板笔记应用

### §1.2 项目愿景

打造一款集Markdown笔记编辑与可视化看板管理于一体的高效个人工作助手，让用户能够快速记录、整理和追踪日常任务与重要事件。

### §1.3 核心价值

- **即时记录**: 一键新建Markdown笔记，自动保存不丢失
- **可视管理**: 看板式布局让任务与日程一目了然
- **灵活扩展**: 支持自定义模块与AI Agent接入

---

## §2. 技术栈

### §2.1 核心技术

| 层级 | 技术 | 版本 | 用途 |
|------|------|------|------|
| 桌面框架 | Electron | latest | 跨平台桌面应用容器 |
| 前端框架 | React | ^18.2.0 | UI组件库 |
| 开发语言 | TypeScript | ^5.0.0 | 类型安全开发 |
| 样式方案 | TailwindCSS | ^3.4.0 | 原子化CSS |
| 构建工具 | Vite | ^5.0.0 | 快速开发与构建 |
| 状态管理 | Zustand | ^4.5.0 | 简洁的状态管理 |
| 路由管理 | React Router | ^6.21.0 | 路由与导航 |

### §2.2 关键依赖

| 功能 | 依赖库 | 版本 |
|------|--------|------|
| Markdown编辑 | @uiw/react-md-editor | latest |
| Markdown渲染 | react-markdown | ^9.0.0 |
| 代码高亮 | react-syntax-highlighter | ^15.5.0 |
| 日期处理 | date-fns | ^3.0.0 |
| 看板拖拽 | react-grid-layout | ^1.4.0 |
| 本地存储 | electron-store | ^8.1.0 |
| 数据库 | better-sqlite3 | ^9.4.0 |
| UI组件 | @radix-ui/* | latest |
| 图标库 | lucide-react | ^0.312.0 |

### §2.3 开发工具

| 工具 | 用途 |
|------|------|
| ESLint | 代码规范检查 |
| Prettier | 代码格式化 |
| TypeScript | 类型检查 |
| Vitest | 单元测试 |
| Playwright | E2E测试 |

---

## §3. 系统架构

### §3.1 高层架构

```
┌─────────────────────────────────────────────────────────┐
│                  NewMD Application                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐ │
│  │   Dashboard │  │  MD Editor  │  │    New Window   │ │
│  │   (看板主界面) │  │  (编辑器)    │  │   (新建笔记)     │ │
│  └──────┬──────┘  └──────┬──────┘  └────────┬────────┘ │
│         │                │                   │          │
│  ┌──────▼────────────────▼───────────────────▼────────┐ │
│  │              React + TypeScript UI Layer           │ │
│  └──────┬────────────────┬───────────────────┬────────┘ │
│         │                │                   │          │
│  ┌──────▼────────────────▼───────────────────▼────────┐ │
│  │              Electron Main Process                 │ │
│  │  (IPC通信、窗口管理、文件系统、系统API)              │ │
│  └──────┬────────────────┬───────────────────┬────────┘ │
│         │                │                   │          │
│  ┌──────▼────────────────▼───────────────────▼────────┐ │
│  │                   Data Layer                       │ │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────────────┐    │ │
│  │  │ SQLite  │  │  Files  │  │ electron-store  │    │ │
│  │  │ (结构化) │  │ (MD文件) │  │   (配置/状态)    │    │ │
│  │  └─────────┘  └─────────┘  └─────────────────┘    │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### §3.2 组件结构

```
src/
├── main/                   # Electron主进程
│   ├── index.ts           # 主入口
│   ├── window-manager.ts  # 窗口管理
│   ├── ipc-handlers/      # IPC处理器
│   └── services/          # 主进程服务
├── renderer/               # 渲染进程 (React)
│   ├── components/        # 公共组件
│   │   ├── ui/           # 基础UI组件
│   │   └── widgets/      # 看板小组件
│   ├── features/         # 功能模块
│   │   ├── dashboard/    # 看板功能
│   │   ├── editor/       # 编辑器功能
│   │   ├── calendar/     # 日历功能
│   │   ├── todo/         # Todo功能
│   │   └── countdown/    # 倒数功能
│   ├── stores/           # Zustand状态管理
│   ├── hooks/            # 自定义Hooks
│   ├── utils/            # 工具函数
│   └── types/            # TypeScript类型
├── shared/                # 共享代码
│   ├── constants/        # 常量定义
│   ├── types/            # 类型定义
│   └── utils/            # 共享工具
└── preload/               # 预加载脚本
    └── index.ts          # 暴露安全API
```

### §3.3 数据流架构

```
UI Components
     │
     ▼
Zustand Stores (State Management)
     │
     ▼
IPC Renderer → Main
     │
     ▼
Services Layer
     │
     ▼
Repositories (Data Access)
     │
     ├──→ SQLite (Events, Todos, Config)
     ├──→ File System (Markdown files)
     └──→ electron-store (App settings)
```

---

## §4. 功能模块

### §4.1 MD笔记编辑器

- **窗口管理**: 独立窗口编辑
- **自动保存**: 定时自动保存 + 文本变化防抖保存
- **文件命名**: `YYYY-MM-DD_HH-MM-SS.md`
- **编辑器特性**: 双栏编辑、实时预览、Markdown语法
- **快捷键**: 支持常用编辑快捷键

### §4.2 可视化看板

- **模块系统**: 可拖拽、可调整大小的模块
- **固定模块**: 日历、事件倒数、TodoList
- **自定义模块**: 预留MCP接口扩展
- **布局保存**: 用户自定义布局持久化

### §4.3 日历模块

- **月视图**: 标准日历展示
- **事件标记**: 单元格内显示事件概览
- **点击交互**: 添加/编辑/删除日程
- **数据联动**: 与事件倒数模块共享数据

### §4.4 事件倒数模块

- **倒计列表**: 显示事件名称和剩余天数
- **优先级**: 支持设置重要程度排序
- **提醒功能**: 可设置提醒时间

### §4.5 TodoList模块

- **多列表管理**: 支持多个独立TodoList
- **任务树**: 支持嵌套子任务
- **完成状态**: 点击完成划掉任务
- **筛选功能**: 按状态筛选显示

---

## §5. 数据模型

### §5.1 Markdown文件

```
notes/
├── 2026-02-01_14-30-00.md
├── 2026-02-01_15-20-30.md
└── ...
```

### §5.2 数据库表结构

```sql
-- 事件表
events (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  is_important BOOLEAN DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

-- TodoList表
todo_lists (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

-- 任务表
tasks (
  id INTEGER PRIMARY KEY,
  list_id INTEGER,
  parent_id INTEGER,  -- 支持任务树
  content TEXT NOT NULL,
  completed BOOLEAN DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (list_id) REFERENCES todo_lists(id)
)

-- 看板布局配置
dashboard_layout (
  id INTEGER PRIMARY KEY,
  widget_type TEXT NOT NULL,
  position_x INTEGER,
  position_y INTEGER,
  width INTEGER,
  height INTEGER,
  config JSON
)
```

---

## §6. 构建与部署

### §6.1 开发命令

```bash
# 安装依赖
npm install

# 开发模式 (热重载)
npm run dev

# 构建应用
npm run build

# 打包应用
npm run dist

# 运行测试
npm test
```

### §6.2 打包配置

| 平台 | 输出 | 配置 |
|------|------|------|
| Windows | .exe, .msi | electron-builder |
| MacOS | .dmg | 后续支持 |
| Linux | .AppImage | 后续支持 |

---

## §7. 路线图

### Phase 1 - MVP (当前)
- [ ] 基础Electron应用框架
- [ ] MD编辑器 (新建、编辑、自动保存)
- [ ] 看板主界面
- [ ] 日历模块基础
- [ ] TodoList基础
- [ ] 数据持久化

### Phase 2 - 增强
- [ ] 事件倒数模块
- [ ] 看板自由拖拽布局
- [ ] 深色主题
- [ ] 历史笔记列表
- [ ] 导出备份功能

### Phase 3 - 扩展
- [ ] MCP接口实现
- [ ] AI Agent接入支持
- [ ] 插件系统基础
- [ ] MacOS支持

### Phase 4 - 跨平台
- [ ] 安卓移动端
- [ ] 云端同步
- [ ] 团队协作功能

---

## §8. 开发规范

### §8.0 文档系统使用规范

#### 新AI接入三步走

1. **阅读项目宪章** → `.claude/commands/project.md`
2. **查看当前进度** → `docs/PROGRESS.md`
3. **查阅经验包** → `docx_for_ai/experience/` ⭐ **优先查阅！**

#### 经验包优先原则 ⭐

在开始任何开发工作前，务必先查阅经验包：
- ✅ 对接新的外部API → 查找API对接类经验
- ✅ 配置新服务 → 查找配置类经验
- ✅ 实现新功能 → 查找方案类经验
- ✅ 遇到问题 → 查找测试类经验

#### 板块系统说明

| 板块 | 路径 | 说明 | 状态 |
|------|------|------|------|
| **经验包** | `./experience/` | 可复用的开发经验 | 固定 |
| **协作** | `./worker/` | 多Agent协作 | 固定 |
| **草稿** | `./drafts/` | 临时文件 | 固定 |

- **固定板块**: experience, worker, drafts - 所有项目必有
- **经验包**: 包含可复用的技术方案和配置，开发前优先查阅

#### 文档维护规范

1. **开发前**: 查阅经验包，避免重复踩坑
2. **开发中**: 在`docs/features/[编号-名称]/`记录详细设计和决策
3. **开发后**: 更新PROGRESS.md，成功方案更新到经验包
4. **测试成功后**: 必须立即更新经验包文档

### §8.1 Git工作流

| 分支 | 用途 | 保护 |
|------|------|------|
| main | 稳定版本 | ✅ 保护 |
| develop | 开发分支 | ✅ 保护 |
| feature/* | 功能开发 | 临时 |
| hotfix/* | 紧急修复 | 临时 |

**Commit规范**: 使用Conventional Commits
```
feat: 新功能
fix: Bug修复
docs: 文档更新
style: 代码格式
refactor: 重构
test: 测试相关
chore: 构建/依赖
```

### §8.2 代码规范

#### 核心原则

- **YAGNI**: 只实现当前需要的功能
- **DRY**: 避免重复代码
- **KISS**: 保持简单易懂
- **TDD**: 优先编写测试

#### TypeScript规范

- 启用strict模式
- 所有函数和变量必须显式类型
- 组件Props必须定义接口
- 避免使用 any

#### React规范

- 使用函数组件 + Hooks
- 自定义Hook以 use 开头
- 组件文件以 .tsx 结尾
- 工具文件以 .ts 结尾

#### 命名规范

| 类型 | 命名 | 示例 |
|------|------|------|
| 组件 | PascalCase | `CalendarWidget.tsx` |
| 函数/变量 | camelCase | `handleClick`, `todoList` |
| 常量 | UPPER_SNAKE_CASE | `MAX_ITEMS` |
| 类型/接口 | PascalCase | `Task`, `UserConfig` |
| 文件 | kebab-case | `api-service.ts` |

### §8.3 测试规范

#### 测试层级

| 层级 | 覆盖率 | 工具 |
|------|--------|------|
| 单元测试 | ≥80% | Vitest |
| 组件测试 | 关键组件 | React Testing Library |
| E2E测试 | 主流程 | Playwright |

#### 必须测试的场景

- 数据持久化读写
- MD文件创建/保存
- IPC通信
- 看板拖拽操作
- 日历/Todo交互

### §8.4 安全规范

- IPC通信使用contextBridge
- 主进程不暴露危险API
- 用户输入内容做转义
- MD渲染使用安全模式
- 不存储敏感信息在明文

### §8.5 经验包更新规范 ⭐

#### 何时更新经验包

当满足以下条件时，**必须**立即创建经验文档：
1. ✅ 成功对接了外部API（包含请求示例和响应格式）
2. ✅ 成功配置了复杂的服务（包含完整步骤）
3. ✅ 解决了一个棘手的技术问题（包含问题分析和解决方案）
4. ✅ 测试通过了关键功能（包含测试方法和结果）
5. ✅ 实现了一个可复用的技术方案（包含设计思路和代码示例）

#### 经验文档模板

见 `docx_for_ai/experience/README.md`

#### 更新流程

1. 创建经验文档: `docx_for_ai/experience/[类型]-[描述].md`
2. 更新索引: 在 `docx_for_ai/experience/README.md` 添加索引条目
3. 遵循ADR格式记录决策

---

## §9. 协作规范

### §9.1 多Agent协作机制

| 文件 | 用途 |
|------|------|
| `docx_for_ai/worker/ACTIVE_DEVELOPMENT.md` | 文件锁定表，防止冲突 |
| `docx_for_ai/worker/tasks/` | 任务分配 |
| `docx_for_ai/worker/work/` | 工作记录 |

### §9.2 开发前必读

1. 查阅 `.claude/commands/project.md` (本文件)
2. 查阅 `docs/PROGRESS.md` 了解当前进度
3. **查阅 `docx_for_ai/experience/` 经验包** ⭐
4. 检查 `docx_for_ai/worker/ACTIVE_DEVELOPMENT.md` 是否有文件锁定

---

## §10. ADR (Architecture Decision Records)

| 编号 | 标题 | 日期 | 状态 |
|------|------|------|------|
| ADR-001 | 选择Electron作为桌面框架 | 2026-02-01 | 提议 |
| ADR-002 | 选择Zustand作为状态管理 | 2026-02-01 | 提议 |
| ADR-003 | SQLite + File System混合存储 | 2026-02-01 | 提议 |

---

## §11. Skill库

| Skill | 用途 | 状态 |
|-------|------|------|
| `/plan` | 功能规划 | ✅ 推荐 |
| `/using-git-worktrees` | 隔离分支 | ✅ 推荐 |
| `/testing-checklist` | 测试验证 | ✅ 推荐 |
| `/doc-system-sync` | 文档同步 | ✅ 必备 |

---

## §12. 速查表

### 常用命令

```bash
# 开发
npm run dev          # 启动开发服务器
npm run build        # 构建生产版本
npm run dist         # 打包可执行文件

# 测试
npm test             # 运行所有测试
npm run test:unit    # 单元测试
npm run test:e2e     # E2E测试

# 代码规范
npm run lint         # ESLint检查
npm run format       # Prettier格式化
```

### 目录速查

| 路径 | 内容 |
|------|------|
| `src/main/` | Electron主进程 |
| `src/renderer/` | 渲染进程 (React) |
| `src/shared/` | 共享代码 |
| `docs/features/` | 功能文档 |
| `docx_for_ai/experience/` | 经验包 ⭐ |
| `materials/` | 版本材料包 |

### 关键配置

| 文件 | 用途 |
|------|------|
| `package.json` | 依赖与脚本 |
| `vite.config.ts` | Vite配置 |
| `electron-builder.json` | 打包配置 |
| `tsconfig.json` | TypeScript配置 |

---

**维护者**: Terminal-X
**最后更新**: 2026-02-01
**文档版本**: v1.0
