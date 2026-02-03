---
name: docx-system-init
description: 新建项目文档系统初始化 - 创建完整目录结构、生成project.md、配置Git集成
category: Initialization
tags: [docs, initialization, scaffold]
---

# 新建项目文档系统初始化

## 概述

为新建项目创建完整的AI协作文档系统，包括：
- 目录结构创建
- project.md宪章规范生成
- 基础文档生成
- 版本材料包模板
- Git集成配置

**特点**: 支持用户定制规范，5分钟快速搭建

## 使用时机

**由doc-system-builder自动调用**:
- 检测到docx_for_ai/不存在
- 项目需要初始化文档系统

**不应直接调用**:
- 应使用 `/doc-system-builder` 作为统一入口

## 工作流程

### Step 1: 检测项目类型

**自动检测**:
```bash
# 检测项目类型
if [ -f "package.json" ] && [ -f "requirements.txt" ]; then
    project_type="Full-stack"
    frontend_exists=true
    backend_exists=true
elif [ -f "package.json" ]; then
    project_type="Frontend"
    frontend_exists=true
elif [ -f "requirements.txt" ] || [ -f "pyproject.toml" ]; then
    project_type="Backend"
    backend_exists=true
elif [ -f "pom.xml" ] || [ -f "build.gradle" ]; then
    project_type="Backend"
    backend_exists=true
else
    project_type="Unknown"
fi

echo "📋 检测到项目类型: $project_type"
```

**技术栈检测**:
```bash
# 前端技术栈
if [ "$frontend_exists" = true ]; then
    # 读取package.json检测
    if grep -q "react" package.json; then
        frontend_framework="React"
        frontend_version=$(grep "react" package.json | head -1 | sed 's/.*: "[\^~]*//' | sed 's/".*//')
    elif grep -q "vue" package.json; then
        frontend_framework="Vue"
    elif grep -q "next" package.json; then
        frontend_framework="Next.js"
    fi
fi

# 后端技术栈
if [ "$backend_exists" = true ]; then
    if [ -f "requirements.txt" ]; then
        if grep -q "fastapi" requirements.txt; then
            backend_framework="FastAPI"
            backend_version=$(grep "fastapi" requirements.txt | sed 's/.*==//' | sed 's/;.*//')
        elif grep -q "django" requirements.txt; then
            backend_framework="Django"
        elif grep -q "flask" requirements.txt; then
            backend_framework="Flask"
        fi
    fi
fi

# 数据库检测
if grep -q "postgresql" requirements.txt || grep -q "psycopg2" requirements.txt; then
    database="PostgreSQL"
elif grep -q "mysql" requirements.txt; then
    database="MySQL"
elif grep -q "mongodb" requirements.txt; then
    database="MongoDB"
fi
```

### Step 2: 收集用户需求（可配置规范）

**使用AskUserQuestion询问**:

```
📋 项目初始化配置

我将为您创建完整的AI协作文档系统。请确认以下信息:
```

**问题1: 项目类型确认**
```
检测到项目类型: [Full-stack/Frontend/Backend]

是否正确?
选项:
- 正确 (推荐)
- Frontend Only
- Backend Only
- Full-stack (前后端)
- Library/Package
```

**问题2: 技术栈确认**
```
检测到技术栈:
- 前端: React 18.2.0
- 后端: FastAPI 0.104.1
- 数据库: PostgreSQL

是否正确?
选项:
- 完全正确 (推荐)
- 部分修改 (请说明)
```

**问题3: 额外规范定制**
```
是否需要添加额外的开发规范?
(核心原则YAGNI/DRY/KISS/TDD不可更改)

可选规范 (多选):
- 额外的编码规范 (如命名约定细节)
- 额外的测试要求 (如覆盖率>90%)
- 额外的Git规范 (如PR模板)
- 额外的API规范 (如版本控制)
- 不需要额外规范 (推荐)
```

**问题4: 需求文档**（新建项目必需）
```
新建项目需要提供需求文档或需求描述

请选择提供方式:
- 已有需求文档（提供文件路径）
- 现在描述需求（交互式输入）
- 跳过，后续补充（⚠️ 不推荐，会影响项目初始化质量）

提示: 如果没有需求文档，我们将使用Plan skill帮助您梳理需求
```

**如果选择"现在描述需求"**:
```python
# 收集需求描述
requirement_input = ask_user("""
请描述项目的核心需求:

1. 项目要解决什么问题？
2. 目标用户是谁？
3. 核心功能有哪些？（至少3个）
4. 有什么特殊约束？（性能、安全、合规等）

请尽可能详细地描述，这将帮助生成更准确的项目规划。
""")

# 保存为需求文档
write_file("docs/REQUIREMENTS.md", requirement_input)
```

**如果选择"跳过"**:
```
⚠️  警告: 未提供需求文档

将跳过项目构建计划生成（Plan阶段）。
您可以后续使用 /plan skill 创建首个功能规划。

强烈建议: 在开始开发前补充需求文档！
```

**问题5: 自定义编码规范**（可选）
```
是否需要提供自定义的编码规范文档?
(核心原则YAGNI/DRY/KISS/TDD将始终保留)

选项:
- 提供规范文档（指定文件路径）
- 使用默认规范 (推荐)

说明: 自定义规范将追加到project.md的§8章节
```

**问题6: Skills选择**
```
选择需要部署的Skills (多选):

推荐的核心Skills:
- ✅ feature-specify (创建Spec - 强制)
- ✅ spec-checklist (验证Spec - 强制)
- ✅ plan (创建Plan - 强制)
- ✅ plan-checklist (验证Plan - 强制)
- ✅ using-git-worktrees (隔离分支 - 强制)
- ✅ implementation-checklist (验证实施 - 强制)
- ✅ testing-checklist (验证测试 - 强制)
- ✅ finishing-branch (完成分支 - 强制)
- ✅ plan-tools (管理plan工具包 - 推荐)

推荐的辅助Skills:
- onboarding (项目入门)
- developer (开发协作)
- design-manager (任务调度)
- parallel-dev (并行开发)
- screenshot (前端截图)
- frontend-style (前端样式)
- devops (部署运维)

选项:
- 全部推荐Skills (推荐)
- 仅核心Skills
- 自定义选择
```

### Step 2.5: 调度Plan创建项目构建计划（新建项目专属）

**仅在新建项目且提供了需求文档时执行**

```python
# 检查条件
if is_new_project and has_requirements:
    print("🎯 检测到新建项目且有需求文档")
    print("将调度Plan skill创建项目构建计划...")

    # 询问是否需要项目构建计划
    need_plan = ask_yes_no("""
新建项目建议创建项目构建计划（Project Plan）

Plan将帮助您:
- 梳理技术架构
- 制定实施路线图
- 识别技术风险
- 规划开发阶段

是否创建项目构建计划？
    """)

    if need_plan:
        # 调用plan skill
        print("正在调用Plan skill...")

        plan_result = execute_skill(
            "plan",
            args={
                "spec": "docs/REQUIREMENTS.md",
                "mode": "project-init",  # 项目初始化模式
                "feature_id": "000",  # 项目构建计划使用特殊编号
                "feature_name": "project-setup"
            }
        )

        if plan_result.success:
            print("✅ 项目构建计划已创建")
            print(f"📂 位置: docs/features/000-project-setup/")
            print(f"📄 查看: docs/features/000-project-setup/plan.md")

            # 将plan结果关键信息提取到project.md
            extract_plan_to_project_md(plan_result)
        else:
            print("⚠️  Plan创建失败，将继续初始化")
            print("您可以后续手动运行 /plan 创建计划")
    else:
        print("已跳过项目构建计划")
        print("提示: 您可以后续使用 /plan 创建")

elif is_new_project and not has_requirements:
    print("⚠️  未提供需求文档，跳过项目构建计划")
    print("建议: 补充docs/REQUIREMENTS.md后，运行 /plan 创建计划")

# 半成品项目（有代码）不需要项目构建计划
# 直接跳过此步骤
```

**Plan在项目初始化模式下的行为**:

当`mode = "project-init"`时，Plan会：
1. 读取REQUIREMENTS.md
2. 分析项目整体架构需求
3. 制定技术选型方案
4. 规划开发阶段（Phase 1, 2, 3...）
5. 识别关键风险和依赖
6. 生成`docs/features/000-project-setup/plan.md`

Plan产出会包含：
- 项目整体架构设计
- 技术栈选型理由
- 数据库设计概要
- API设计概要
- 分阶段实施路线图
- 技术风险评估

这些信息会提取关键部分到`project.md`的相关章节。

### Step 3: 创建目录结构（动态创建）⭐

**核心改进**: 根据项目实际情况动态创建目录，避免空目录

```bash
echo "📁 创建目录结构..."

# 核心目录（固定）
mkdir -p .claude/commands
mkdir -p .claude/skills
mkdir -p .claude/templates

# 功能文档目录
mkdir -p docs/features

# 版本材料包
mkdir -p materials/templates

# AI协作文档系统
echo "📚 创建 docx_for_ai/ 目录..."

# 固定板块（所有项目都有）⭐
mkdir -p docx_for_ai/experience
mkdir -p docx_for_ai/worker/{tasks,work,templates}
mkdir -p docx_for_ai/drafts/{experiments,notes}

echo "✅ 固定板块创建完成: experience, worker, drafts"

# 动态板块（根据检测结果创建）⭐
dynamic_sections=""

if [ "$has_frontend" = true ]; then
    mkdir -p docx_for_ai/frontend
    echo "✅ 检测到前端代码，创建 frontend/ 目录"
    dynamic_sections="${dynamic_sections}frontend, "
fi

if [ "$has_backend" = true ]; then
    mkdir -p docx_for_ai/backend
    echo "✅ 检测到后端代码，创建 backend/ 目录"
    dynamic_sections="${dynamic_sections}backend, "
fi

if [ "$has_database" = true ]; then
    mkdir -p docx_for_ai/database
    echo "✅ 检测到数据库使用，创建 database/ 目录"
    dynamic_sections="${dynamic_sections}database"
fi

# 去除末尾逗号
dynamic_sections=$(echo "$dynamic_sections" | sed 's/, $//')

if [ -n "$dynamic_sections" ]; then
    echo "✅ 动态板块创建完成: $dynamic_sections"
else
    echo "ℹ️  未检测到前端/后端/数据库代码，仅创建固定板块"
fi

echo "✅ 目录结构创建完成"
```

**检测逻辑**（从 Step 1 传入）:

```bash
# 前端检测
has_frontend=false
if [ -f "package.json" ] || [ -d "frontend/src" ]; then
    has_frontend=true
elif [ -d "src" ] && find src -name "*.jsx" -o -name "*.tsx" | grep -q .; then
    has_frontend=true
fi

# 后端检测
has_backend=false
if [ -f "requirements.txt" ] || [ -f "pyproject.toml" ]; then
    has_backend=true
elif [ -f "pom.xml" ] || [ -f "build.gradle" ]; then
    has_backend=true
elif [ -f "go.mod" ]; then
    has_backend=true
elif [ -d "backend/app" ] || [ -d "backend/src" ]; then
    has_backend=true
fi

# 数据库检测
has_database=false
if [ "$has_backend" = true ]; then
    # 检查依赖
    if [ -f "requirements.txt" ]; then
        if grep -qE "psycopg2|pymongo|mysqlclient|sqlalchemy" requirements.txt; then
            has_database=true
        fi
    fi

    # 检查迁移目录
    if [ -d "alembic" ] || [ -d "migrations" ]; then
        has_database=true
    fi

    # 检查docker-compose
    if [ -f "docker-compose.yml" ]; then
        if grep -qE "postgres|mysql|mongodb" docker-compose.yml; then
            has_database=true
        fi
    fi
fi
```

### Step 4: 生成project.md

**基于模板 + 用户定制**:

```bash
echo "📝 生成project.md宪章规范..."

# 读取模板
template=".claude/templates/project-template.md"

# 替换占位符
sed "s/{{PROJECT_NAME}}/$project_name/g" $template | \
sed "s/{{FRONTEND_FRAMEWORK}}/$frontend_framework/g" | \
sed "s/{{BACKEND_FRAMEWORK}}/$backend_framework/g" | \
# ... 更多替换
> .claude/commands/project.md

# ⭐ 自动插入§8.0文档系统使用规范
echo "  📚 插入§8.0文档系统使用规范..."
doc_system_rules=".claude/templates/DOC_SYSTEM_USAGE_RULES.md"

# 在§8章节开头插入§8.0
sed -i '/^## §8\. 开发规范/r '$doc_system_rules .claude/commands/project.md

# ⭐ 自动插入§8.5经验包更新规范
echo "  🎁 插入§8.5经验包更新规范..."
experience_rules=".claude/templates/PROJECT_MD_SECTION_8_5.md"

# 在§9章节前插入§8.5
sed -i '/^## §9\./i\' -e '$r '$experience_rules .claude/commands/project.md

# 添加用户定制规范
if [ "$custom_coding_standards" = true ]; then
    # 在§8章节追加用户定制的编码规范
    echo "  ⚙️  追加用户定制的编码规范..."
fi

echo "✅ project.md生成完成 (约3000行，包含§8.0和§8.5)"
```

**填充内容**:
- §1-7: 基础章节（使用检测到的技术栈）
- §8: 开发规范
  - **§8.0: 文档系统使用规范** ⭐ **自动生成**
    - 新AI接入三步骤
    - 导向文件使用原则
    - 经验包优先原则
    - 板块系统说明
    - 文档维护规范
  - §8.1: Git工作流
  - §8.2: 代码规范
  - §8.3: 测试规范
  - §8.4: 安全规范
  - **§8.5: 经验包更新规范** ⭐ **自动生成**
  - （其他用户定制规范）
- §9: 协作规范（标准）
- §10: ADR（空，待填充）
- §11: Skill库（基于用户选择）
- §12: 速查表（自动生成）

### Step 5: 生成PROGRESS.md

```bash
echo "📊 生成PROGRESS.md..."

cat > docs/PROGRESS.md << 'EOF'
# 项目进度

**当前阶段**: 项目启动
**整体完成度**: 0%

---

## 项目信息

- 项目类型: [Full-stack/Frontend/Backend]
- 技术栈: [检测到的技术栈]
- 创建时间: [当前时间]

---

## 已完成功能

暂无

---

## 进行中

- 项目初始化

---

## Roadmap

### 短期目标
- [ ] 完成项目基础架构
- [ ] 开发第一个功能

### 中期目标
- [ ] 功能模块开发

### 长期目标
- [ ] 生产环境部署

---

**最后更新**: [当前时间]
EOF

echo "✅ PROGRESS.md生成完成"
```

### Step 6: 生成docx_for_ai/README.md（包含经验包）⭐

```bash
echo "📚 生成docx_for_ai/README.md..."

# 构建动态板块表格
dynamic_sections_table=""
if [ "$has_frontend" = true ]; then
    dynamic_sections_table="${dynamic_sections_table}| **前端** | \`./frontend/\` | 前端代码文档 | 动态 |
"
fi
if [ "$has_backend" = true ]; then
    dynamic_sections_table="${dynamic_sections_table}| **后端** | \`./backend/\` | 后端代码文档 | 动态 |
"
fi
if [ "$has_database" = true ]; then
    dynamic_sections_table="${dynamic_sections_table}| **数据库** | \`./database/\` | 数据库文档 | 动态 |
"
fi

cat > docx_for_ai/README.md << EOF
# AI协作开发文档系统 - 快速导航

**版本**: 3.0
**最后更新**: $(date '+%Y-%m-%d %H:%M:%S')

---

## 🚀 快速开始

### 新LLM接入三步走

1. **📖 阅读项目宪章** → \`.claude/commands/project.md\`
2. **📊 查看当前进度** → \`docs/PROGRESS.md\`
3. **🎁 查阅经验包** → \`docx_for_ai/experience/\` ⭐ **优先查阅！**

---

## 📂 文档板块导航

| 板块 | 路径 | 说明 | 状态 |
|------|------|------|------|
| **经验包** ⭐ | \`./experience/\` | 可复用的开发经验 | 固定 |
${dynamic_sections_table}| **协作** | \`./worker/\` | 多Agent协作 | 固定 |
| **草稿** | \`./drafts/\` | 临时文件 | 固定 |

**说明**:
- ⭐ **经验包**: 所有项目必有，包含可复用的技术方案和配置
- **固定板块**: experience, worker, drafts
- **动态板块**: 根据项目实际情况创建（前端/后端/数据库）

---

## 🎯 基于目的的快速导航

| 我想... | 去哪里 |
|---------|--------|
| 查找类似问题的解决方案 | \`experience/\` ⭐ |
| 了解外部API的对接方式 | \`experience/\` 查找API类文档 |
| 了解项目概述 | \`.claude/commands/project.md\` §1 |
| 查看技术栈 | \`.claude/commands/project.md\` §2 |
| 理解系统架构 | \`.claude/commands/project.md\` §3 |
| 了解开发规范 | \`.claude/commands/project.md\` §8 |
| 查看项目进度 | \`docs/PROGRESS.md\` |
| 开发新功能 | \`docs/features/\` (创建新目录) |
| 多Agent协作 | \`worker/\` |

---

## 💡 重要提示

### 经验包优先原则 ⭐

**在开始任何开发工作前，务必先查阅经验包！**

查阅时机：
- ✅ 对接新的外部API → 查找API对接类经验
- ✅ 配置新服务 → 查找配置类经验
- ✅ 实现新功能 → 查找方案类经验
- ✅ 遇到问题 → 查找测试类经验

### 经验包更新规则

当你完成以下工作时，**必须立即更新经验包**：
1. 成功对接外部API
2. 成功配置复杂服务
3. 解决棘手技术问题
4. 测试通过关键功能
5. 实现可复用方案

详见: \`.claude/commands/project.md\` §8.5 经验包更新规范

---

**维护团队**: ${PROJECT_NAME:-项目团队}
EOF

echo "✅ docx_for_ai/README.md生成完成"
```

### Step 6.5: 生成experience/README.md（经验包导向）⭐

```bash
echo "🎁 生成经验包导向文件..."

cat > docx_for_ai/experience/README.md << 'EOF'
# 经验包导向

**最后更新**: $(date '+%Y-%m-%d %H:%M:%S')

---

## 📚 经验文档索引

### API对接类

暂无

---

### 配置类

暂无

---

### 方案类

暂无

---

### 测试类

暂无

---

## 📝 使用指南

### 何时查阅经验包？

在以下情况下，应该先查阅经验包：
1. ✅ 对接新的外部API
2. ✅ 配置新的服务或组件
3. ✅ 遇到类似的技术问题
4. ✅ 需要实现类似的功能
5. ✅ 开始一个新的技术尝试

### 何时创建经验文档？

当满足以下条件时，**必须**立即创建经验文档：
1. ✅ 成功对接了外部API（包含请求示例和响应格式）
2. ✅ 成功配置了复杂的服务（包含完整步骤）
3. ✅ 解决了一个棘手的技术问题（包含问题分析和解决方案）
4. ✅ 测试通过了关键功能（包含测试方法和结果）
5. ✅ 实现了一个可复用的技术方案（包含设计思路和代码示例）

**重要**: 经验文档应在测试成功后**立即创建**，不要拖延！

### 经验文档模板

#### 文件命名规范

格式：`[类型]-[简短描述].md`

类型前缀：
- `api-` - API对接类
- `config-` - 配置类
- `solution-` - 方案类
- `test-` - 测试类
- `integration-` - 集成类

示例：
- `api-feishu-auth.md`
- `config-nginx-proxy.md`
- `solution-websocket-reconnect.md`
- `test-payment-flow.md`

#### 标准模板结构

```markdown
# [经验名称]

**创建日期**: YYYY-MM-DD
**创建者**: Terminal-X
**标签**: [tag1, tag2, tag3]

---

## 解决的问题

简要描述这个经验解决了什么问题，在什么场景下有用。

---

## 背景

详细描述问题背景、为什么需要这个方案、之前遇到了什么困难。

---

## 解决方案

### 核心思路

简要说明解决思路。

### 详细步骤

#### 1. 步骤一

详细描述...

\`\`\`代码示例\`\`\`

#### 2. 步骤二

详细描述...

\`\`\`代码示例\`\`\`

---

## 测试结果

### 测试方法

如何测试这个方案...

### 测试数据

输入数据...

### 实际结果

输出结果...

---

## 注意事项

### 坑点

- ⚠️ 注意事项1
- ⚠️ 注意事项2

### 最佳实践

- ✅ 建议1
- ✅ 建议2

---

## 相关资源

- [官方文档链接]
- [参考文章]
- [相关代码文件]

---

**最后更新**: YYYY-MM-DD
```

#### 更新导向文件

创建经验文档后，必须在本文件中添加索引条目：

```markdown
#### [文档名称].md
- **解决问题**: xxx
- **描述**: 简要描述
- **关键词**: tag1, tag2, tag3
- **创建日期**: YYYY-MM-DD
- **创建者**: Terminal-X
```

---

## 🎯 质量要求

### 必须包含的内容

1. ✅ **解决的问题** - 清晰描述
2. ✅ **详细步骤** - 可直接复制执行
3. ✅ **代码示例** - 真实可用的代码
4. ✅ **测试结果** - 实际运行结果
5. ✅ **注意事项** - 坑点和最佳实践

### 禁止的做法

1. ❌ 只写"成功对接了XXX"没有细节
2. ❌ 只贴代码没有说明
3. ❌ 没有测试结果验证
4. ❌ 创建文档后不更新导向文件

---

**维护规范**: 经验文档必须包含可直接复制执行的步骤和代码
EOF

echo "✅ 经验包导向文件生成完成"
```

### Step 7: 生成动态板块的README.md ⭐

```bash
echo "📄 为动态板块生成导向文件..."

# 前端README
if [ "$has_frontend" = true ]; then
    cat > docx_for_ai/frontend/README.md << 'EOF'
# 前端板块导向

**最后更新**: $(date '+%Y-%m-%d %H:%M:%S')

---

## 📂 板块文档

本板块包含前端代码的详细文档。

### 文档列表

待同步：运行 `/doc-system-sync` 后将生成以下文档：
- `components.md` - 组件详细说明
- `pages.md` - 页面文档
- `data_flow.md` - 数据流文档
- `api_calls.md` - API调用关系

---

## 📖 使用说明

- 查看组件实现 → `components.md`
- 了解页面结构 → `pages.md`
- 理解数据流 → `data_flow.md`
- 查看API调用 → `api_calls.md`

---

**维护**: 代码变更后使用 `/doc-system-sync` 更新文档
EOF
    echo "✅ frontend/README.md 生成完成"
fi

# 后端README
if [ "$has_backend" = true ]; then
    cat > docx_for_ai/backend/README.md << 'EOF'
# 后端板块导向

**最后更新**: $(date '+%Y-%m-%d %H:%M:%S')

---

## 📂 板块文档

本板块包含后端代码的详细文档。

### 文档列表

待同步：运行 `/doc-system-sync` 后将生成以下文档：
- `models.md` - 数据模型文档
- `api_endpoints.md` - API端点文档
- `services.md` - 服务层文档
- `business_logic.md` - 业务逻辑文档

---

## 📖 使用说明

- 查看数据模型 → `models.md`
- 查看API定义 → `api_endpoints.md`
- 了解服务层 → `services.md`
- 理解业务逻辑 → `business_logic.md`

---

**维护**: 代码变更后使用 `/doc-system-sync` 更新文档
EOF
    echo "✅ backend/README.md 生成完成"
fi

# 数据库README
if [ "$has_database" = true ]; then
    cat > docx_for_ai/database/README.md << 'EOF'
# 数据库板块导向

**最后更新**: $(date '+%Y-%m-%d %H:%M:%S')

---

## 📂 板块文档

本板块包含数据库相关的详细文档。

### 文档列表

待同步：运行 `/doc-system-sync` 后将生成以下文档：
- `schema.md` - 数据库Schema文档
- `migrations.md` - 迁移记录文档

---

## 📖 使用说明

- 查看表结构 → `schema.md`
- 查看迁移记录 → `migrations.md`

---

**维护**: 数据库变更后使用 `/doc-system-sync` 更新文档
EOF
    echo "✅ database/README.md 生成完成"
fi

echo "✅ 动态板块导向文件生成完成"
```

### Step 8: 创建materials/templates/

```bash
echo "📦 创建版本材料包模板..."

# 创建模板README
cat > materials/README.md << 'EOF'
# 项目版本材料包

**用途**: 保存每个版本的完整项目材料，用于版本追溯和文档留档

---

## 材料包版本列表

| 版本 | 发布日期 | 说明 | 材料包路径 |
|------|---------|------|-----------|
| - | - | - | - |

---

## 创建新版本材料包

### 1. 复制模板
```bash
cp -r materials/templates materials/v0.x.x
```

### 2. 填充内容
按照模板填写各个文档

### 3. 更新本README
在版本列表中添加新版本

---

**维护规范**: 材料包一旦创建不可修改（只读）
EOF

# 创建模板目录结构
mkdir -p materials/templates/{architecture,api,database,frontend,backend,deployment,testing}

# 创建各模板README
for dir in architecture api database frontend backend deployment testing; do
    cat > materials/templates/$dir/README.md << EOF
# $dir 材料模板

此目录包含 $dir 相关的版本材料模板。

---

## 使用方法

复制此目录到 materials/v0.x.x/$dir/ 并填充实际内容。
EOF
done

# 创建VERSION_INFO模板
cat > materials/templates/VERSION_INFO_TEMPLATE.md << 'EOF'
# 版本信息: v{{VERSION}}

**版本号**: v{{VERSION}}
**发布日期**: {{DATE}}
**代码分支**: release/v{{VERSION}}
**Git Tag**: v{{VERSION}}

---

## 版本概述

{{VERSION_SUMMARY}}

**主要新增功能**:
{{NEW_FEATURES}}

---

## 技术栈快照

### 前端
{{FRONTEND_TECH_STACK}}

### 后端
{{BACKEND_TECH_STACK}}

### 数据库
{{DATABASE_TECH}}

---

## 数据库Schema版本

**当前Schema版本**: v{{SCHEMA_VERSION}}

**核心表**:
{{DATABASE_TABLES}}

---

## API端点统计

**总端点数**: {{ENDPOINT_COUNT}}

**按模块分类**:
{{API_MODULES}}

---

## 文件统计

### 前端
- 组件数量: {{COMPONENT_COUNT}}
- 功能模块: {{FRONTEND_MODULE_COUNT}}
- 代码行数: ~{{FRONTEND_LOC}}行

### 后端
- 路由模块: {{ROUTER_COUNT}}
- 数据模型: {{MODEL_COUNT}}
- 代码行数: ~{{BACKEND_LOC}}行

---

**材料包创建日期**: {{DATE}}
EOF

# 创建RELEASE_NOTES模板
cat > materials/templates/RELEASE_NOTES_TEMPLATE.md << 'EOF'
# Release Notes - v{{VERSION}}

**发布日期**: {{DATE}}

---

## 🎉 新增功能

{{NEW_FEATURES_DETAIL}}

---

## 🐛 Bug修复

{{BUG_FIXES}}

---

## 🔧 改进优化

{{IMPROVEMENTS}}

---

## ⚠️ Breaking Changes

{{BREAKING_CHANGES}}

---

## 📝 升级指南

{{UPGRADE_GUIDE}}

---

## 🙏 致谢

{{ACKNOWLEDGMENTS}}
EOF

echo "✅ 版本材料包模板创建完成"
```

### Step 8: 部署Skills

```bash
echo "🔧 部署Skills..."

# 根据用户选择复制Skills
if [ "$deploy_all_skills" = true ]; then
    # 复制所有推荐Skills到.claude/skills/
    # 按分类组织
    mkdir -p .claude/skills/{init,planning,development,testing,deployment,tools}

    # 复制init类
    cp -r [源skill路径]/doc-system-builder .claude/skills/init/
    cp -r [源skill路径]/docx-system-init .claude/skills/init/
    cp -r [源skill路径]/doc-system-sync .claude/skills/init/

    # ... 复制其他skills
fi

echo "✅ Skills部署完成"
```

### Step 9: 创建worker协作文件

```bash
echo "👥 创建协作文件..."

# ACTIVE_DEVELOPMENT.md
cat > docx_for_ai/worker/ACTIVE_DEVELOPMENT.md << 'EOF'
# 当前活跃开发（文件锁定表）

**最后更新**: [当前时间]

---

## 锁定规则

- 同一文件同一时间只能由一个终端修改
- 开发前在此登记要修改的文件
- 开发后立即解除锁定

---

## 当前锁定文件

| 文件路径 | 锁定者 | 开始时间 | 预计完成 | 任务说明 |
|----------|--------|----------|----------|----------|
| - | - | - | - | - |

---

## 锁定历史

[最近解锁记录]
EOF

# 任务模板
cat > docx_for_ai/worker/templates/TASK_TEMPLATE.md << 'EOF'
# Task: [任务名称]

**分配给**: Terminal-X
**创建时间**: YYYY-MM-DD HH:MM
**优先级**: 高/中/低

---

## 一、任务目标
简要描述要实现的功能

## 二、涉及文件
- file1.js (修改)
- file2.py (新建)

## 三、验收标准
- [ ] 功能A完成
- [ ] 测试通过
- [ ] 文档更新

## 四、参考资料
- 相关文档链接
EOF

# 工作记录模板
cat > docx_for_ai/worker/templates/WORK_TEMPLATE.md << 'EOF'
# 工作记录: [任务名称]

**终端**: Terminal-X
**开始时间**: YYYY-MM-DD HH:MM
**状态**: 进行中/待测试/已完成

---

## 工作目标
简述任务目标

## 进度追踪
- [x] 步骤1
- [ ] 步骤2
- [ ] 步骤3

## 遇到的问题
### 问题1: XXX
- 现象: ...
- 原因: ...
- 解决: ...

## 下一步计划
...
EOF

echo "✅ 协作文件创建完成"
```

### Step 10: Git初始commit

```bash
echo "🔄 Git初始化..."

# 检查Git仓库
if [ ! -d ".git" ]; then
    echo "⚠️  未检测到Git仓库"
    read -p "是否初始化Git仓库? (y/n) " init_git
    if [ "$init_git" = "y" ]; then
        git init
        echo "✅ Git仓库初始化完成"
    else
        echo "⚠️  跳过Git初始化"
        return
    fi
fi

# 创建.gitignore（如果不存在）
if [ ! -f ".gitignore" ]; then
    cat > .gitignore << 'EOF'
# AI协作临时文件
docx_for_ai/drafts/
docx_for_ai/worker/work/

# 环境变量
.env
.env.local

# 依赖
node_modules/
__pycache__/
*.pyc

# IDE
.vscode/
.idea/
EOF
fi

# Git提交
git add .
git commit -m "docs: 初始化AI协作文档系统

- 创建project.md项目宪章规范
- 创建完整文档目录结构
- 生成PROGRESS.md极简进度
- 部署推荐Skills
- 配置多Agent协作机制

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"

echo "✅ Git初始提交完成"
```

### Step 11: 显示完成信息

```bash
# 构建动态板块说明
dynamic_info=""
if [ "$has_frontend" = true ]; then
    dynamic_info="${dynamic_info}    ├── frontend/ (前端文档) ✅ 已创建
"
fi
if [ "$has_backend" = true ]; then
    dynamic_info="${dynamic_info}    ├── backend/ (后端文档) ✅ 已创建
"
fi
if [ "$has_database" = true ]; then
    dynamic_info="${dynamic_info}    ├── database/ (数据库文档) ✅ 已创建
"
fi

cat << EOF
✅ 文档系统初始化完成！

📂 已创建:
  .claude/
    ├── commands/project.md (项目宪章 - 约2500行)
    │   └── 包含 §8.5 经验包更新规范 ⭐
    ├── skills/ (已部署 ${SKILL_COUNT:-X} 个Skills)
    └── templates/ (模板文件)

  docs/
    ├── PROGRESS.md (极简进度)
    └── features/ (功能文档目录)

  materials/
    ├── README.md
    └── templates/ (版本材料包模板)

  docx_for_ai/ (v3.0)
    ├── README.md (快速导航 v3.0) ⭐
    ├── experience/ (经验包) ⭐ 固定板块
    │   └── README.md (经验包导向文件)
${dynamic_info}    ├── worker/ (多Agent协作) 固定板块
    └── drafts/ (临时文件) 固定板块

📊 项目信息:
  - 项目类型: ${PROJECT_TYPE:-检测中}
  - 技术栈: ${TECH_STACK:-检测中}
  - 固定板块: experience, worker, drafts
  - 动态板块: ${dynamic_sections:-无}
  - 已部署Skills: ${SKILL_COUNT:-X}个

🚀 下一步:
  1. 阅读 .claude/commands/project.md 了解项目规范
  2. 查看 docs/PROGRESS.md 了解当前进度
  3. ⭐ 优先查阅 docx_for_ai/experience/ 经验包
  4. 使用 /onboarding skill 快速上手项目

💡 重要提示:
  ⭐ 经验包优先原则:
     - 开发前先查阅 experience/ 避免重复踩坑
     - 测试成功后立即更新经验包（必须！）
     - 详见 project.md §8.5 经验包更新规范

  - 核心信息都在 project.md 中（约2500行，一次加载）
  - 功能文档集中在 docs/features/[编号-名称]/
  - 版本发布时创建 materials/v0.x.x/ 材料包
  - 多Agent协作使用 docx_for_ai/worker/ 机制
  - 动态板块：根据项目实际情况创建（前端/后端/数据库）

⏱️  初始化用时: ${INIT_TIME:-X}秒

---

如需更新文档系统，运行: /doc-system-builder
EOF
```

## 配置选项

### 默认配置

```yaml
project_type: Auto-detect
tech_stack: Auto-detect
custom_standards: false
deploy_skills: all_recommended
git_integration: true
```

### 自定义配置

用户可通过AskUserQuestion自定义：
- 项目类型
- 技术栈
- 额外规范
- Skills选择
- Git集成

## 错误处理

### 常见错误

**错误1**: 权限不足
```
错误: 无法创建目录 .claude/
解决: 检查当前目录写入权限
```

**错误2**: Git未初始化（非致命）
```
警告: 未检测到Git仓库
操作: 询问用户是否初始化
```

**错误3**: 技术栈检测失败
```
警告: 无法检测技术栈
操作: 询问用户手动输入
```

## 示例

### 示例1: Full-stack项目初始化

```
用户: /doc-system-builder

AI检测:
- docx_for_ai/: 不存在
- package.json: 存在 (React 18.2.0)
- requirements.txt: 存在 (FastAPI 0.104.1)
- 判断: 新建项目初始化

AI调用: /docx-system-init

流程:
1. 检测项目类型: Full-stack
2. 检测技术栈: React + FastAPI + PostgreSQL
3. 询问用户确认: ✓ 确认
4. 询问额外规范: 不需要
5. 询问Skills选择: 全部推荐
6. 创建目录结构: ✓
7. 生成project.md: ✓ (2500行)
8. 生成PROGRESS.md: ✓
9. 创建materials模板: ✓
10. 部署Skills: ✓ (16个)
11. 创建worker文件: ✓
12. Git提交: ✓

结果:
✅ 文档系统初始化完成
⏱️  用时: 45秒
```

### 示例2: 空项目初始化

```
用户: /doc-system-builder

AI检测:
- docx_for_ai/: 不存在
- 代码目录: 不存在
- 判断: 空项目初始化

AI调用: /docx-system-init

流程:
1. 检测项目类型: Unknown
2. 询问用户: 选择项目类型 → Backend
3. 询问技术栈: 手动输入 → Python FastAPI
4. 询问额外规范: 不需要
5. 询问Skills选择: 全部推荐
6-11: [同上]

结果:
✅ 文档系统初始化完成（框架模式）
📝 提示: 待有代码后运行 /doc-system-sync 填充内容
```

## 与其他Skill的关系

- **被调用**: doc-system-builder
- **后续调用**: doc-system-sync (如有代码)
- **用户使用**: onboarding (了解项目)

---

**版本**: 1.0
**最后更新**: 2026-01-19
**维护者**: Skills开发团队
