---
name: doc-system-builder
description: AI协作文档系统构建器 - 智能初始化入口，多场景判断并自动路由，支持半成品项目完全梳理
category: Initialization
tags: [docs, initialization, onboarding, project-analysis]
version: 2.0.0
---

# 文档系统构建器 v2.0

## 概述

**统一初始化入口**，智能判断项目状态并自动路由到对应skill。

### 核心能力

- 🔍 **智能场景判断** - 自动识别4种项目场景
- 🤖 **智能路由** - 自动或语义选择子skill
- 📊 **项目深度分析** - 使用预制脚本完全梳理项目
- 🧹 **旧代码发现** - 自动检测无用代码和文件
- 📖 **全面文档** - 确保LLM能清晰了解整个项目

### 支持的场景

| 场景 | 文档体系 | 代码情况 | 执行策略 |
|------|---------|---------|---------|
| **场景1** | ❌ 无 | ❌ 无代码（新项目） | 创建框架 → 等待开发 |
| **场景2** | ❌ 无 | ✅ 有代码（半成品） | 创建框架 → **完全梳理** |
| **场景3** | ✅ 有 | ✅ 有代码 | **更新文档** → 同步代码 |
| **场景4** | ✅ 有 | ⚠️ 有变更 | **增量更新** → 同步变更 |

---

## 使用时机

### 必须使用

- ✅ **新项目启动** - 项目第一件事
- ✅ **半成品项目** - 中途加入需要梳理
- ✅ **文档过时** - 代码变更后同步文档
- ✅ **团队协作** - 建立AI协作文档系统

### 不必使用

- ❌ 文档系统已完整且最新
- ❌ 仅需修改单个文档
- ❌ 临时性项目

---

## 智能判断流程

### Step 1: 项目状态检测

```python
def detect_project_status():
    """
    检测项目当前状态

    Returns:
        {
            "has_doc_system": bool,      # 是否有文档体系
            "has_code": bool,             # 是否有代码
            "code_quality": str,          # "clean" | "messy" | "empty"
            "project_type": str,          # "new" | "in-progress" | "mature"
            "code_dirs": list,            # 代码目录列表
            "tech_stack": dict            # 技术栈信息
        }
    """

    status = {}

    # 1. 检查文档体系
    status["has_doc_system"] = (
        os.path.exists("docx_for_ai") and
        os.path.exists(".claude/commands/project.md")
    )

    # 2. 检查代码目录
    code_dirs = []

    if os.path.exists("frontend/src"):
        code_dirs.append("frontend/")

    if os.path.exists("backend/app") or os.path.exists("backend/src"):
        code_dirs.append("backend/")

    if os.path.exists("src") and not ("frontend" in code_dirs or "backend" in code_dirs):
        code_dirs.append("src/")

    status["has_code"] = len(code_dirs) > 0
    status["code_dirs"] = code_dirs

    # 3. 评估代码质量（通过文件数量和TODO标记）
    if status["has_code"]:
        file_count = count_code_files(code_dirs)
        todo_count = count_todo_markers(code_dirs)

        if file_count < 10:
            status["code_quality"] = "empty"
        elif todo_count > file_count * 0.2:  # TODO超过20%
            status["code_quality"] = "messy"
        else:
            status["code_quality"] = "clean"
    else:
        status["code_quality"] = "empty"

    # 4. 判断项目类型
    if not status["has_code"]:
        status["project_type"] = "new"
    elif not status["has_doc_system"]:
        status["project_type"] = "in-progress"
    else:
        status["project_type"] = "mature"

    # 5. 检测技术栈
    status["tech_stack"] = detect_tech_stack()

    return status


def detect_tech_stack():
    """检测技术栈"""
    tech_stack = {
        "frontend": [],
        "backend": [],
        "database": [],
        "tools": []
    }

    # 检测前端
    if os.path.exists("package.json"):
        with open("package.json") as f:
            content = f.read()
            if "react" in content:
                tech_stack["frontend"].append("React")
            if "vue" in content:
                tech_stack["frontend"].append("Vue")
            if "next" in content:
                tech_stack["frontend"].append("Next.js")

    # 检测后端
    if os.path.exists("requirements.txt"):
        with open("requirements.txt") as f:
            content = f.read()
            if "fastapi" in content.lower():
                tech_stack["backend"].append("FastAPI")
            if "django" in content.lower():
                tech_stack["backend"].append("Django")
            if "flask" in content.lower():
                tech_stack["backend"].append("Flask")

    # 检测数据库
    if os.path.exists("docker-compose.yml"):
        with open("docker-compose.yml") as f:
            content = f.read()
            if "postgres" in content.lower():
                tech_stack["database"].append("PostgreSQL")
            if "mysql" in content.lower():
                tech_stack["database"].append("MySQL")
            if "mongodb" in content.lower():
                tech_stack["database"].append("MongoDB")
            if "redis" in content.lower():
                tech_stack["tools"].append("Redis")

    return tech_stack
```

### Step 2: 场景识别与路由

```python
def route_to_skill(status):
    """
    根据项目状态路由到对应的skill

    Args:
        status: 项目状态字典

    Returns:
        执行计划
    """

    # 场景1: 新项目无代码
    if not status["has_doc_system"] and not status["has_code"]:
        print("📦 检测到: 新项目（无代码）")
        print("  执行策略: 创建文档框架")
        print()

        return {
            "scenario": 1,
            "description": "新项目无代码",
            "skills": [
                {"name": "docx-system-init", "mode": "framework_only"}
            ],
            "next_steps": [
                "开始开发代码",
                "开发后运行 /doc-system-sync 同步文档"
            ]
        }

    # 场景2: 半成品项目无文档
    elif not status["has_doc_system"] and status["has_code"]:
        print("🔥 检测到: 半成品项目（无文档体系）")
        print("  代码目录:", ", ".join(status["code_dirs"]))
        print("  代码质量:", status["code_quality"])
        print("  执行策略: 创建框架 → 运行分析脚本 → 完全梳理")
        print()

        # 询问用户是否需要深度分析
        need_deep_analysis = ask_user_yes_no(
            "是否需要运行深度代码分析？（推荐，帮助LLM完全理解项目）"
        )

        return {
            "scenario": 2,
            "description": "半成品项目无文档（关键场景）",
            "skills": [
                {"name": "docx-system-init", "mode": "framework_only"},
                {"name": "run_analysis_scripts", "deep": need_deep_analysis},
                {"name": "doc-system-sync", "mode": "full_review", "find_old_code": True}
            ],
            "next_steps": [
                "查看 project_analysis/ 了解项目全貌",
                "阅读生成的文档系统",
                "清理检测到的旧代码"
            ]
        }

    # 场景3: 有文档体系需要更新
    elif status["has_doc_system"] and status["has_code"]:
        print("🔄 检测到: 已有文档体系")
        print("  执行策略: 更新文档 → 同步代码变更")
        print()

        # 检查上次同步时间
        last_sync = get_last_sync_time()
        if last_sync:
            print(f"  上次同步: {last_sync}")

        return {
            "scenario": 3,
            "description": "已有文档体系需要更新",
            "skills": [
                {"name": "doc-system-sync", "mode": "incremental"}
            ],
            "next_steps": [
                "查看更新的文档",
                "验证变更是否正确同步"
            ]
        }

    # 场景4: 仅有文档无代码（异常场景）
    else:
        print("⚠️  检测到: 异常场景（有文档无代码）")
        print("  可能原因: 代码目录移动或删除")
        print()

        return {
            "scenario": 4,
            "description": "异常场景",
            "skills": [],
            "next_steps": [
                "检查代码目录是否存在",
                "如果是新项目，删除旧文档重新初始化"
            ]
        }
```

### Step 3: 执行计划

```python
def execute_plan(plan, status):
    """执行生成的计划"""

    print(f"\n{'='*60}")
    print(f"📋 执行计划: 场景{plan['scenario']} - {plan['description']}")
    print(f"{'='*60}\n")

    for i, skill_config in enumerate(plan["skills"], 1):
        skill_name = skill_config["name"]

        print(f"[{i}/{len(plan['skills'])}] 执行: {skill_name}")
        print()

        # 特殊处理：运行分析脚本
        if skill_name == "run_analysis_scripts":
            run_project_analysis(
                deep=skill_config.get("deep", False)
            )
            continue

        # 调用子skill
        if skill_name == "docx-system-init":
            invoke_skill("docx-system-init", skill_config)

        elif skill_name == "doc-system-sync":
            invoke_skill("doc-system-sync", skill_config)

        print()

    # 显示后续步骤
    print(f"\n{'='*60}")
    print("✅ 执行完成！")
    print(f"{'='*60}\n")

    print("📋 下一步建议:\n")
    for i, step in enumerate(plan["next_steps"], 1):
        print(f"   {i}. {step}")

    print()
```

---

## 项目深度分析

### 自动运行分析脚本

```python
def run_project_analysis(deep=False):
    """
    运行项目分析脚本

    Args:
        deep: 是否运行深度分析（Python脚本）
    """

    print("🔍 运行项目分析...")
    print()

    # 1. 运行快速分析（Bash脚本）
    print("1️⃣ 快速结构分析...")
    bash_script = Path(__file__).parent / "scripts" / "analyze_project.sh"

    subprocess.run([
        "bash", str(bash_script),
        ".",  # 项目根目录
        "./project_analysis"  # 输出目录
    ])

    print("✅ 快速分析完成")
    print()

    # 2. 运行深度分析（Python脚本，可选）
    if deep:
        print("2️⃣ 深度代码分析...")
        python_script = Path(__file__).parent / "scripts" / "analyze_project_deep.py"

        subprocess.run([
            "python", str(python_script),
            ".",  # 项目根目录
            "./project_analysis"  # 输出目录
        ])

        print("✅ 深度分析完成")
        print()

    # 3. 显示分析结果位置
    print(f"📊 分析报告已生成: ./project_analysis/")
    print()
    print("📖 报告索引:")
    print("   - 00_SUMMARY.md - 快速了解")
    print("   - 01_project_overview.md - 项目结构")
    print("   - 02_tech_stack.md - 技术栈")
    print("   - 04_frontend_structure.md - 前端结构")
    print("   - 05_backend_structure.md - 后端结构")
    print("   - 06_potential_issues.md - 潜在问题")

    if deep:
        print("   - 07_frontend_deep_analysis.md - 前端深度分析")
        print("   - 08_backend_deep_analysis.md - 后端深度分析")
        print("   - 09_code_issues.md - 代码问题检测")
        print("   - analysis_data.json - 完整JSON数据")

    print()

    # 4. 建议LLM阅读顺序
    print("💡 建议LLM阅读顺序:")
    print("   1. 00_SUMMARY.md → 快速了解")
    print("   2. 01_project_overview.md → 掌握结构")
    print("   3. 02_tech_stack.md → 了解技术")
    print("   4. 04_frontend_structure.md / 05_backend_structure.md → 深入代码")
    print("   5. 06_potential_issues.md → 发现问题")
    if deep:
        print("   6. 09_code_issues.md → 检测无用代码")
    print()
```

### 分析脚本输出

分析脚本会生成：

**快速分析** (Bash):
- `01_project_overview.md` - 项目概览、目录结构、Git状态
- `02_tech_stack.md` - 技术栈检测（前后端框架、数据库）
- `03_code_statistics.md` - 代码统计（文件数、行数）
- `04_frontend_structure.md` - 前端结构（组件、页面、路由）
- `05_backend_structure.md` - 后端结构（API、模型、服务）
- `06_potential_issues.md` - 潜在问题（旧文件、TODO标记）

**深度分析** (Python):
- `07_frontend_deep_analysis.md` - 前端深度分析
  - 未使用的组件
  - API调用映射
  - 状态管理分析
- `08_backend_deep_analysis.md` - 后端深度分析
  - 未使用的模型
  - API端点完整列表
  - 服务层分析
- `09_code_issues.md` - 代码问题检测
  - 未使用的文件
  - 未使用的组件/模型
  - 前端调用但后端缺失的API
- `analysis_data.json` - 完整JSON数据

---

## 用户交互

### 语义选择子skill

用户可以通过语义描述选择特定的子skill：

```
用户: "我只想创建文档框架，不要同步代码"
AI: 好的，只执行 docx-system-init (framework_only模式)

用户: "我要完全梳理这个半成品项目"
AI: 好的，执行完整流程：
    1. 创建文档框架
    2. 运行深度分析脚本
    3. 完全同步代码并发现旧代码

用户: "只更新文档，不要重新分析"
AI: 好的，只执行 doc-system-sync (incremental模式)
```

### 自动路由 vs 用户选择

**自动路由** (默认):
```python
# AI自动判断并执行最佳策略
status = detect_project_status()
plan = route_to_skill(status)
execute_plan(plan, status)
```

**用户选择**:
```python
# 用户语义描述需求
user_intent = parse_user_intent(user_message)

if user_intent == "framework_only":
    plan = {"skills": [{"name": "docx-system-init", "mode": "framework_only"}]}

elif user_intent == "full_review":
    plan = {"skills": [
        {"name": "docx-system-init", "mode": "framework_only"},
        {"name": "run_analysis_scripts", "deep": True},
        {"name": "doc-system-sync", "mode": "full_review"}
    ]}

execute_plan(plan, status)
```

---

## 完成信息

```
✅ 文档系统构建完成！

📂 已创建/更新的文档:
  - .claude/commands/project.md (项目宪章规范)
    └─ 包含 §8.5 经验包更新规范 ⭐
  - docs/PROGRESS.md (极简进度汇总)
  - docs/features/ (功能文档目录)
  - materials/ (版本材料包目录)
  - docx_for_ai/ (AI协作文档系统 v3.0) ⭐
    ├─ README.md (总导向文件 v3.0)
    ├─ experience/ (经验包) ⭐ 固定板块
    │   └─ README.md (经验包导向文件)
    ├─ frontend/ (前端代码文档) [动态创建]
    ├─ backend/ (后端代码文档) [动态创建]
    ├─ database/ (数据库文档) [动态创建]
    ├─ worker/ (多Agent协作) 固定板块
    └─ drafts/ (临时文件) 固定板块

  - project_analysis/ (项目分析报告 - 辅助工具)
    ├─ 00_SUMMARY.md
    ├─ 01_project_overview.md
    ├─ 02_tech_stack.md
    ├─ 03_code_statistics.md
    ├─ 04_frontend_structure.md
    ├─ 05_backend_structure.md
    ├─ 06_potential_issues.md
    └─ ... (深度分析报告，如果启用)

📊 统计:
  - 项目类型: [Full-stack/Frontend/Backend]
  - 技术栈: [检测到的技术栈]
  - 固定板块: experience, worker, drafts
  - 动态板块: [根据项目实际创建]
  - 代码文件: XXX 个
  - 代码行数: XXX,XXX 行
  - 潜在问题: XX 个
  - 未使用代码: XX 处

🚀 下一步:
  1. ⭐ 优先查阅 docx_for_ai/experience/ 经验包
  2. 阅读 .claude/commands/project.md 了解项目规范（§8.5 经验包规范）
  3. 查看 docs/PROGRESS.md 了解当前进度
  4. 阅读 project_analysis/00_SUMMARY.md 快速了解项目结构
  5. 查看 project_analysis/06_potential_issues.md 发现需要清理的代码
  6. 使用 /onboarding skill 快速上手

💡 重要提示:
  ⭐ 经验包优先原则:
     - 开发前先查阅 experience/ 避免重复踩坑
     - 测试成功后立即更新经验包（必须！）
     - 详见 project.md §8.5 经验包更新规范

  - 文档系统 v3.0: 动态板块 + 经验包机制
  - 项目分析报告是辅助索引，核心靠模型深度阅读
  - 功能文档集中在docs/features/[编号-名称]/
  - 版本发布时创建materials/v0.x.x/材料包
  - 定期运行 /doc-system-sync 保持文档最新
```

---

## 实现要点

### 1. 智能判断

- 不仅检查文件存在性，还评估代码质量
- 通过TODO标记、文件数量判断项目成熟度
- 自动检测技术栈，为后续文档提供上下文

### 2. 分析脚本集成

- Bash脚本：快速、轻量、跨平台
- Python脚本：深度、精确、代码级分析
- 模块化设计，可单独运行或集成调用

### 3. 半成品项目优化

**关键点**：半成品项目（场景2）执行完整流程：
1. 创建文档框架
2. 运行分析脚本（生成项目全貌）
3. 完全同步代码（深度阅读，发现旧代码）

### 4. 旧代码发现

通过分析脚本自动检测：
- 未使用的组件
- 未使用的数据模型
- 未使用的文件
- .old, .backup后缀文件
- 前端调用但后端缺失的API

---

## 版本历史

### v2.0.0 (2026-01-20)

**新增**:
- ✅ 4种场景精细判断
- ✅ 预制分析脚本（Bash + Python）
- ✅ 半成品项目完全梳理流程
- ✅ 旧代码自动发现
- ✅ 智能路由和用户语义选择

**改进**:
- ✅ 更准确的项目状态检测
- ✅ 更清晰的执行计划
- ✅ 更详细的完成信息

### v1.0.0 (2026-01-19)

- 初始版本
- 基本的3种场景判断
- 简单路由逻辑

---

**最后更新**: 2026-01-20
