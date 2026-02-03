---
name: doc-system-sync
description: 已有项目文档同步 - 精读代码生成文档，更新project.md，支持增量更新
category: Initialization
tags: [docs, sync, code-analysis]
---

# 文档系统同步器

## 概述

针对已有代码的项目，通过精读代码自动生成/更新文档系统：
- 扫描frontend/backend/database代码结构
- 生成基于实际代码的文档
- 更新project.md填充真实信息
- 生成PROGRESS.md（基于Git历史）
- 支持增量更新（对比变化）

## 使用时机

**必须使用**:
- 已有代码但无文档系统（首次同步）
- 代码有重大变更需要更新文档
- 新增模块/功能后同步文档
- 定期文档维护（建议每个版本发布前）

**不使用**:
- 项目无代码（空框架）
- 文档已是最新且无代码变化

## 前置条件

**必需**:
1. 文档框架已存在（.claude/commands/project.md, docx_for_ai/）
   - 如不存在，先调用 `/docx-system-init`
2. 至少有一个代码目录（frontend/src/ 或 backend/app/）

**可选**:
- Git仓库（用于生成PROGRESS.md）
- package.json/requirements.txt（用于检测技术栈版本）

## 工作流程

### Phase 1: 确认文档系统框架

```bash
# 检查必需文件是否存在
check_prerequisites() {
    local missing_files=()

    if [ ! -f ".claude/commands/project.md" ]; then
        missing_files+=("project.md")
    fi

    if [ ! -d "docx_for_ai" ]; then
        missing_files+=("docx_for_ai/")
    fi

    if [ ${#missing_files[@]} -gt 0 ]; then
        echo "⚠️  缺少文档框架，需要先初始化"
        echo "缺少: ${missing_files[*]}"
        echo ""
        echo "正在调用 /docx-system-init 创建框架..."
        # 调用docx-system-init
        return 1
    fi

    echo "✅ 文档框架完整"
    return 0
}
```

### Phase 2: 精读代码扫描

#### 2.1 检测项目类型

```bash
# 自动检测项目类型
detect_project_type() {
    local has_frontend=false
    local has_backend=false
    local project_type=""

    if [ -d "frontend/src" ]; then
        has_frontend=true
    fi

    if [ -d "backend/app" ] || [ -d "backend/src" ]; then
        has_backend=true
    fi

    if [ "$has_frontend" = true ] && [ "$has_backend" = true ]; then
        project_type="Full-stack"
    elif [ "$has_frontend" = true ]; then
        project_type="Frontend"
    elif [ "$has_backend" = true ]; then
        project_type="Backend"
    else
        project_type="Unknown"
    fi

    echo "📋 项目类型: $project_type"
}
```

#### 2.2 前端代码扫描（Frontend）

**使用Task工具Explore模式**:

```
Task(
  subagent_type="Explore",
  prompt="扫描frontend/src/目录，分析项目结构：
  1. 识别所有功能模块（features/目录下）
  2. 列出每个模块的组件、服务、工具函数
  3. 识别路由配置（App.js或router相关文件）
  4. 识别全局状态管理（redux/context等）
  5. 识别API服务封装（services/或api/）

  输出格式：
  - 模块名称
  - 模块路径
  - 主要组件列表
  - 服务/工具函数
  - 路由路径（如有）
  ",
  description="扫描前端代码结构"
)
```

**生成文档**: `docx_for_ai/frontend/README.md`

```markdown
# 前端代码文档

## 技术栈
- React: [检测到的版本]
- [其他依赖...]

## 功能模块

### 1. [模块名称]
- **路径**: `frontend/src/features/[模块名]/`
- **功能**: [模块描述]
- **组件**:
  - `Component1.js` - [组件说明]
  - `Component2.js` - [组件说明]
- **服务**:
  - `service.js` - [服务说明]
- **路由**: `/[路径]`

## API服务
[列出所有API调用封装...]

## 全局状态
[状态管理方案和结构...]
```

#### 2.3 后端代码扫描（Backend）

**使用Task工具Explore模式**:

```
Task(
  subagent_type="Explore",
  prompt="扫描backend/app/目录，分析项目结构：
  1. 识别所有路由端点（api/routers/目录）
  2. 列出每个路由的HTTP方法和路径
  3. 识别数据模型（models/目录）
  4. 识别业务服务（services/目录）
  5. 识别CRUD操作（crud/目录）
  6. 识别后台任务（celery/tasks/或类似）

  输出格式：
  - 路由文件名
  - API端点列表（方法 + 路径 + 功能描述）
  - 关联的模型
  - 关联的服务
  ",
  description="扫描后端代码结构"
)
```

**生成文档**: `docx_for_ai/backend/README.md`

```markdown
# 后端代码文档

## 技术栈
- FastAPI: [检测到的版本]
- SQLAlchemy: [版本]
- [其他依赖...]

## API端点

### 1. [模块名] (router/[模块名].py)

#### GET /api/[路径]
- **功能**: [描述]
- **参数**: [参数列表]
- **返回**: [返回值结构]
- **模型**: `Model名`
- **服务**: `Service名`

## 数据模型

### [Model名] (models/[文件名].py)
- **表名**: `table_name`
- **字段**:
  - `field1`: [类型] - [说明]
  - `field2`: [类型] - [说明]
- **关系**:
  - [关联模型描述]

## 业务服务

### [Service名] (services/[文件名].py)
- **功能**: [描述]
- **主要方法**:
  - `method1()` - [说明]
  - `method2()` - [说明]

## 后台任务
[Celery任务列表...]
```

#### 2.4 数据库结构扫描（Database）

**扫描方式**:

```bash
# 1. 优先读取alembic迁移文件（最准确）
if [ -d "backend/alembic/versions" ]; then
    echo "📊 从Alembic迁移文件分析数据库结构..."
    # 使用Glob工具列出所有迁移文件
    # 使用Read工具读取最新的迁移文件
fi

# 2. 备选：读取models定义
if [ -d "backend/app/models" ]; then
    echo "📊 从SQLAlchemy模型分析数据库结构..."
    # 使用Task工具扫描models/目录
fi
```

**生成文档**: `docx_for_ai/database/README.md`

```markdown
# 数据库文档

## 技术栈
- PostgreSQL: [版本]
- SQLAlchemy ORM

## 数据表

### [表名]
- **模型**: `ModelName` (models/[文件].py)
- **说明**: [表的功能描述]
- **字段**:
  | 字段名 | 类型 | 约束 | 说明 |
  |--------|------|------|------|
  | id | Integer | PK | 主键 |
  | name | String(100) | NOT NULL | [说明] |
  | ... | ... | ... | ... |
- **索引**:
  - `idx_[字段名]` on ([字段])
- **外键**:
  - `fk_[字段名]` → `[关联表].[字段]`

## 表关系图
```
[表名1] 1:N [表名2]
[表名2] N:1 [表名3]
...
```

## 迁移历史
- 最新版本: [alembic版本号]
- 迁移文件数: [数量]
```

### Phase 3: 更新project.md

**智能填充逻辑**:

```python
# 从扫描结果提取信息更新project.md

def update_project_md():
    """
    读取project.md，基于代码扫描结果填充/更新：

    §2 技术栈:
      - 从package.json提取前端依赖版本
      - 从requirements.txt提取后端依赖版本
      - 填充技术栈表格

    §3 项目结构:
      - 列出所有功能模块（基于frontend/src/features/）
      - 列出所有API路由（基于backend/app/api/routers/）

    §4 核心功能模块:
      - 每个模块的详细描述
      - 对应的前端组件和后端API

    §5 API端点列表:
      - 所有API端点的完整列表
      - 按模块分组

    §6 数据库设计:
      - 所有表的列表
      - 关键字段说明
      - 表关系概述

    §10 架构决策记录 (ADR):
      - 如果发现特殊架构模式，记录决策理由
    """
```

**更新示例**:

```markdown
## §2. 技术栈

### 2.1 前端技术栈
| 技术 | 版本 | 用途 | 选型理由 |
|------|------|------|----------|
| React | 18.2.0 | UI框架 | 组件化、生态丰富 |
| OnlyOffice | 7.5.1 | 文档编辑 | 支持协同编辑 |
| Axios | 1.6.0 | HTTP客户端 | Promise封装、拦截器 |

### 2.2 后端技术栈
| 技术 | 版本 | 用途 | 选型理由 |
|------|------|------|----------|
| FastAPI | 0.104.1 | Web框架 | 高性能、自动API文档 |
| SQLAlchemy | 2.0.23 | ORM | 类型安全、迁移支持 |
| Celery | 5.3.4 | 异步任务 | 可靠的任务队列 |

## §3. 项目结构

### 3.1 前端模块
- **approval**: 审批任务管理（6个组件）
- **template**: 模板规则管理（8个组件）
- **admin**: 系统管理（3个组件）
- **auth**: 用户认证（2个组件）
- **settings**: 系统设置（4个组件）

### 3.2 后端模块
- **approval**: 审批相关API（7个端点）
- **templates**: 模板管理API（6个端点）
- **parser**: 文档解析API（4个端点）
- **auth**: 认证授权API（5个端点）

## §5. API端点列表

### Approval模块
- `GET /api/approval/tasks` - 获取审批任务列表
- `POST /api/approval/tasks` - 创建新审批任务
- `GET /api/approval/tasks/{id}` - 获取任务详情
- `PUT /api/approval/tasks/{id}` - 更新任务
- ...
```

### Phase 4: 生成PROGRESS.md

**基于Git历史**:

```bash
# 使用Git日志生成进度文档
generate_progress_md() {
    echo "# 项目进度汇总" > docs/PROGRESS.md
    echo "" >> docs/PROGRESS.md
    echo "**最后更新**: $(date +%Y-%m-%d)" >> docs/PROGRESS.md
    echo "" >> docs/PROGRESS.md
    echo "---" >> docs/PROGRESS.md
    echo "" >> docs/PROGRESS.md

    # 从Git日志提取功能（基于feat:提交）
    git log --grep="^feat" --oneline --all | while read commit_hash message; do
        # 提取功能描述
        # 尝试找到对应的docs/features/目录
        echo "- [功能名称](docs/features/[编号-名称]/spec.md)" >> docs/PROGRESS.md
    done
}
```

**PROGRESS.md格式**（极简原则）:

```markdown
# 项目进度汇总

**最后更新**: 2026-01-20

---

## ✅ 已完成

- [飞书文档集成](docs/features/001-feishu-integration/spec.md)
- [规则库管理](docs/features/002-rule-library/spec.md)
- [通知系统](docs/features/003-notification/spec.md)
- [合同类型权限](docs/features/004-contract-permissions/spec.md)

## 🚧 进行中

- [OnlyOffice插件优化](docs/features/005-onlyoffice-plugin/spec.md)

## 📋 计划中

- [审批流程优化](docs/features/006-approval-workflow/spec.md)

---

**统计**:
- 已完成功能: 4
- 进行中: 1
- 计划中: 1
```

### Phase 5: 增量更新模式

**对比逻辑**:

```python
def incremental_update():
    """
    更新模式：对比代码变化

    1. 读取现有文档
    2. 扫描当前代码
    3. 对比差异：
       - 新增模块 → 添加到文档
       - 删除模块 → 从文档移除
       - 修改模块 → 更新描述
    4. 仅更新变化部分
    """

    # 示例：检测新增的路由
    existing_routes = extract_routes_from_doc("docx_for_ai/backend/README.md")
    current_routes = scan_routes_from_code("backend/app/api/routers/")

    new_routes = current_routes - existing_routes
    removed_routes = existing_routes - current_routes

    if new_routes:
        print(f"🆕 发现新增API: {len(new_routes)}个")
        # 添加到文档

    if removed_routes:
        print(f"🗑️  发现删除API: {len(removed_routes)}个")
        # 从文档移除
```

### Phase 6: 询问创建材料包（可选）

**完成后提示**:

```
✅ 文档同步完成！

📊 更新统计:
  - 新增功能模块: 2个
  - 新增API端点: 8个
  - 新增数据表: 3个
  - 更新project.md章节: §2, §3, §5, §6

📝 已更新文档:
  - .claude/commands/project.md
  - docx_for_ai/frontend/README.md
  - docx_for_ai/backend/README.md
  - docx_for_ai/database/README.md
  - docs/PROGRESS.md

💡 建议:
  是否创建版本材料包？ (y/n)

  如果选择y，将创建:
    materials/v[版本号]/
    ├─ VERSION_INFO.md
    ├─ RELEASE_NOTES.md
    ├─ architecture/ (架构图)
    ├─ api/ (API完整文档)
    ├─ database/ (数据库完整文档)
    └─ frontend/ (前端完整文档)
```

## 实现细节

### 使用Task工具的Explore模式

**关键原则**:
- 所有代码扫描必须使用Task工具（避免context使用过多）
- 指定thoroughness level: "medium"（平衡速度和质量）
- 明确输出格式要求

**示例调用**:

```python
Task(
    subagent_type="Explore",
    prompt="""
    扫描frontend/src/features/目录，快速识别所有功能模块。

    对于每个模块，提取：
    1. 模块名称（文件夹名）
    2. 主要组件文件（.js/.jsx，不要css/test文件）
    3. 组件的export名称

    输出格式（JSON）：
    [
      {
        "module": "approval",
        "path": "frontend/src/features/approval/components/",
        "components": [
          {"file": "ApprovalTaskDetail.js", "export": "ApprovalTaskDetail"},
          {"file": "ApprovalTasksPage.js", "export": "ApprovalTasksPage"}
        ]
      }
    ]

    thoroughness: medium
    """,
    description="快速扫描前端模块"
)
```

### 智能版本检测

**package.json解析**:

```bash
# 提取前端依赖版本
if [ -f "frontend/package.json" ]; then
    # 使用Read工具读取package.json
    # 提取dependencies中的版本号
    react_version=$(jq -r '.dependencies.react' frontend/package.json)
    echo "React: $react_version"
fi
```

**requirements.txt解析**:

```bash
# 提取后端依赖版本
if [ -f "backend/requirements.txt" ]; then
    # 使用Read工具读取requirements.txt
    # 解析格式：package==version
    grep "^fastapi" backend/requirements.txt
fi
```

### 文档模板引擎

**占位符替换**:

```python
def fill_template(template_content, data):
    """
    替换模板中的占位符

    支持的占位符格式：
    - {{VARIABLE}} - 简单替换
    - {{#IF condition}}...{{/IF}} - 条件块
    - {{#EACH items}}...{{/EACH}} - 循环块
    """

    # 简单替换
    for key, value in data.items():
        template_content = template_content.replace(
            f"{{{{{key}}}}}",
            str(value)
        )

    return template_content

# 使用示例
template = read_file(".claude/templates/project-template.md")
data = {
    "PROJECT_NAME": "JOTO Contract Review",
    "PROJECT_BACKGROUND": "合同审查系统...",
    "FRONTEND_TECH_STACK": "| React | 18.2.0 | ... |",
}
project_md = fill_template(template, data)
```

## 输出示例

### 首次同步（有代码项目）

```
🔄 文档系统同步开始...

📋 Phase 1: 检查文档框架
✅ project.md 存在
✅ docx_for_ai/ 存在

📋 Phase 2: 扫描代码结构
  🔍 检测项目类型: Full-stack

  📊 前端扫描...
     - 发现5个功能模块
     - 发现23个组件
     - 发现6个服务文件

  📊 后端扫描...
     - 发现8个路由模块
     - 发现35个API端点
     - 发现12个数据模型
     - 发现6个业务服务

  📊 数据库扫描...
     - 发现15个数据表
     - 发现23个迁移文件

📋 Phase 3: 更新project.md
  ✏️  填充 §2 技术栈 (React 18.2.0, FastAPI 0.104.1)
  ✏️  填充 §3 项目结构 (5个前端模块, 8个后端模块)
  ✏️  填充 §5 API端点 (35个端点)
  ✏️  填充 §6 数据库设计 (15个表)

📋 Phase 4: 生成PROGRESS.md
  📝 从Git历史提取4个已完成功能
  📝 识别1个进行中功能

📋 Phase 5: 生成模块文档
  ✅ docx_for_ai/frontend/README.md (1,245 lines)
  ✅ docx_for_ai/backend/README.md (1,567 lines)
  ✅ docx_for_ai/database/README.md (892 lines)

✅ 文档同步完成！

📊 统计:
  - 项目类型: Full-stack
  - 前端模块: 5个 (23个组件)
  - 后端API: 35个端点
  - 数据表: 15个
  - 文档总行数: 约6,200行

📝 已生成/更新:
  - .claude/commands/project.md (2,850 lines)
  - docs/PROGRESS.md (45 lines)
  - docx_for_ai/frontend/README.md
  - docx_for_ai/backend/README.md
  - docx_for_ai/database/README.md

💡 建议:
  是否创建版本材料包 v0.1.1？ (y/n)
```

### 增量更新（文档已存在）

```
🔄 文档系统更新开始...

📋 Phase 1: 对比代码变化
  🆕 新增模块:
     - frontend: ruleLibrary (4个组件)
     - backend: rule_library (6个API)

  🆕 新增数据表:
     - rule_libraries
     - rule_library_items

  ✏️  修改模块:
     - backend: approval (新增2个API)

📋 Phase 2: 更新文档
  ✏️  frontend/README.md: 添加ruleLibrary模块
  ✏️  backend/README.md: 添加rule_library模块 + 更新approval
  ✏️  database/README.md: 添加2个新表
  ✏️  project.md: 更新 §3, §5, §6

✅ 文档更新完成！

📊 变更统计:
  - 新增前端组件: 4个
  - 新增API端点: 8个
  - 新增数据表: 2个
  - 更新文档: 4个文件

🚀 下一步:
  建议运行Git commit提交文档变更
```

## 注意事项

1. **代码扫描范围**: 仅扫描约定的目录（frontend/src/, backend/app/），不扫描node_modules/, __pycache__/等
2. **性能优化**: 使用Task工具Explore模式，避免直接读取大量文件
3. **版本检测**: 优先从package.json/requirements.txt读取，备选从import语句推断
4. **增量更新**: 对比文件修改时间，仅扫描变化的模块
5. **Git集成**: 如果无Git仓库，PROGRESS.md基于目录结构推断
6. **错误处理**: 如果代码结构不符合约定，提示用户手动指定目录

## 错误处理

### 错误1: 文档框架不存在

```
❌ 错误: 未找到文档系统框架

缺少文件:
  - .claude/commands/project.md
  - docx_for_ai/

解决方案:
  正在自动调用 /docx-system-init 创建框架...
```

### 错误2: 无法检测代码目录

```
❌ 错误: 未找到标准代码目录

检测结果:
  - frontend/src/: 不存在
  - backend/app/: 不存在
  - backend/src/: 不存在

建议:
  1. 确认项目结构是否符合约定
  2. 手动指定代码目录位置
```

### 错误3: Git仓库未初始化

```
⚠️  警告: 未检测到Git仓库

影响:
  - 无法从Git历史生成PROGRESS.md
  - 将基于目录结构推断功能列表

建议:
  运行 `git init` 初始化Git仓库
```

## 调用方式

### 直接调用

```
用户: "同步文档系统" 或 "更新项目文档"
AI: 调用此skill，执行代码扫描和文档更新
```

### 被doc-system-builder调用

```
doc-system-builder检测到:
  - 更新模式（文档已存在）
  - 初始化模式 + 有代码

→ 自动调用doc-system-sync
```

## 与其他Skill的关系

- **被调用**: `doc-system-builder` (统一入口)
- **调用**: 无（终端skill）
- **依赖**: `docx-system-init` (如文档框架不存在)
- **后续**: 材料包生成（可选）

---

**版本**: 1.0
**最后更新**: 2026-01-20
**维护者**: Skills开发团队
