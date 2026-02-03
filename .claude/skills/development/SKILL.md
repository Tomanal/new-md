---
name: development
description: 开发系统入口 - 支持单agent开发和多agent协作开发两种模式
category: Development
tags: [development, coding, collaboration, workflow]

# 子技能
sub_skills:
  - single-agent-dev    # 单agent开发
  - multi-agent-dev     # 多agent协作开发
  - dev-finish          # 开发完成标记

# 工具包
tools:
  - browser-collab      # 浏览器协作plan工具
  - email-notifier      # 邮件通知工具
---

# Development - 开发系统

## 概述

Development系统是功能实施的核心，提供从计划到编码到测试的完整开发流程。支持两种开发模式：

1. **单agent开发**: 单个AI Terminal独立完成开发任务
2. **多agent协作开发**: 多个AI Terminal（Claude Code/Gemini/Codex）并行协作完成复杂长期任务

## 使用前提

⚠️ **强制要求**: 必须先完成Plan才能开始开发

```bash
# 检查是否有plan
ls docs/features/*/plan.md

# 如果没有，先运行plan
/plan "功能需求描述"
```

## 调用方式

### 方式1: 单agent开发（快速独立开发）

```bash
# 直接开发（自动检测当前任务）
/development

# 指定功能编号
/development --feature 005

# 指定plan目录
/development --plan docs/features/005-rule-library/
```

**适用场景**:
- 功能相对独立
- 开发周期短（1-3天）
- 不需要并行开发多个模块

### 方式2: 多agent协作开发（长期复杂项目）

```bash
# 启动协作开发
/development --collaborate

# 指定plan并协作
/development --collaborate --plan docs/features/006-ai-recommendation/

# 继续中断的协作任务
/development --continue --task collaborative-task-001 --plan docs/features/006-ai-recommendation/
```

**适用场景**:
- 大型复杂功能
- 开发周期长（>3天）
- 需要并行开发多个模块
- 涉及前后端多层架构

### 方式3: 标记开发完成

```bash
# 当前功能开发完成
/dev-finish

# 指定任务完成
/dev-finish --task 005-rule-library
```

## 开发流程总览

### 单agent开发流程

```
Phase 0: 前置检查
  ├─ 检测plan存在性 ✅
  ├─ 检测GitHub仓库连接
  └─ 检测开发环境
     ↓
Phase 1: 任务确认
  ├─ 找到当前任务
  ├─ 展示任务信息
  └─ 用户确认
     ↓
Phase 2: 架构/计划/代码了解
  ├─ 读取plan.md
  ├─ 读取project.md（开发者宪章）
  ├─ 创建整体todo清单
  └─ 检查当前项目代码
     ↓
Phase 3: 创建GitHub分支
  ├─ 使用git worktree
  ├─ 创建feature分支
  └─ 切换到新分支
     ↓
Phase 4: 完成所有代码
  ├─ 按todo清单逐步实现
  ├─ 遵循开发者宪章规范
  └─ 实时更新todo状态
     ↓
Phase 5: 测试所有代码
  ├─ 运行单元测试
  ├─ 运行集成测试
  ├─ 修复失败的测试
  └─ 确保所有测试通过
     ↓
Phase 6: 提交代码至分支
  ├─ Git add & commit
  ├─ 推送到远程分支
  └─ 创建Pull Request（可选）
```

### 多agent协作开发流程

```
Phase 0: 前置检查
  ├─ 检测plan存在性 ✅
  └─ 检测plan完整度 ⭐
     ↓
Phase 1: 任务确认
  ├─ 找到当前任务
  └─ 用户确认
     ↓
Phase 2: Plan完整度检查 ⭐
  ├─ 检查技术栈是否明确
  ├─ 检查架构设计是否完整
  ├─ 检查实施步骤是否具体
  └─ 如果不够完整 → 强制启动交互式plan
     ↓
Phase 3: Designer角色转换 🎯
  ├─ 当前LLM自动变成Designer（项目技术经理）
  ├─ 读取完整plan
  └─ 理解整体架构
     ↓
Phase 4: 里程碑划分 📊
  ├─ 将plan分解为多个里程碑
  ├─ 每个里程碑包含具体子任务
  ├─ 建立里程碑依赖关系
  └─ 生成里程碑计划文档
     ↓
Phase 5: 任务分发 📤
  ├─ 为每个子任务选择协作者
  ├─ 生成任务文档（含目录、规则、宪章）
  ├─ 通过CLI通信分发任务
  └─ 协作者确认任务接收
     ↓
Phase 6: 开发-测试-验证循环 🔄
  ├─ 协作者开始开发
  ├─ Designer监控进度
  ├─ 完成后运行测试
  ├─ 如果测试失败：
  │   ├─ 分析失败原因
  │   ├─ 调用plan重新设计部分功能
  │   ├─ 重新分配任务
  │   └─ 继续开发
  └─ 直到里程碑所有任务完成
     ↓
Phase 7: 里程碑验证
  ├─ 集成所有子任务代码
  ├─ 运行完整测试
  ├─ 验证里程碑目标达成
  ├─ 📧 发送邮件通知用户
  └─ 开始下一个里程碑
     ↓
Phase 8: 完成与输出 ✅
  ├─ 所有里程碑完成
  ├─ 生成协作开发报告
  ├─ 更新总进度文档
  └─ 📧 发送最终完成通知
```

## 核心机制

### 1. Plan完整度检查（协作开发专属）

协作开发要求plan必须足够完整，因为需要划分里程碑。

**检查项**:
- ✅ 技术栈明确（前端、后端、数据库）
- ✅ 架构设计清晰（模块划分、数据模型、API设计）
- ✅ 实施步骤具体（每个步骤可独立执行）
- ✅ 验收标准可测试

**不通过处理**:
```python
if not is_plan_complete(plan):
    print("❌ Plan不够完整，无法划分里程碑")
    print("🔄 强制启动交互式plan完善需求...")

    # 调用plan skill的交互式模式
    run_interactive_plan(feature_dir)

    # 完善后重新检查
    plan = read_plan(feature_dir)
    if is_plan_complete(plan):
        print("✅ Plan已完善，可以开始协作开发")
    else:
        print("❌ Plan仍不够完整，请手动完善")
        exit(1)
```

### 2. Designer角色机制

**角色转换**:
```
用户调用 /development --collaborate
  ↓
当前LLM（假设是Claude Code）
  ↓
自动变成 Designer（项目技术经理）
  ↓
职责:
  - 划分里程碑
  - 分配任务
  - 监控进度
  - 写总进度文档
  - 协调协作者
```

**Designer的输出**:
- `docs/collaborative/{task-id}/milestones.md` - 里程碑计划
- `docs/collaborative/{task-id}/progress.md` - 总进度（Designer维护）
- `docs/collaborative/{task-id}/tasks/task-{n}.md` - 任务文档
- `docs/collaborative/{task-id}/reports/milestone-{n}-report.md` - 里程碑报告

**协作者的输出**:
- `docs/collaborative/{task-id}/tasks/task-{n}-work-log.md` - 工作日志（协作者维护）
- `docs/collaborative/{task-id}/tasks/task-{n}-revisions.md` - 修订记录（协作者维护）

### 3. 任务分发机制

**分发内容**:
```json
{
  "task_id": "task-001",
  "task_name": "实现规则库API层",
  "milestone": "milestone-1",
  "assignee": "gemini-terminal-1",
  "documents": {
    "task_doc": "docs/collaborative/task-001/tasks/task-001.md",
    "work_log_template": "docs/collaborative/task-001/tasks/task-001-work-log.md",
    "revision_log_template": "docs/collaborative/task-001/tasks/task-001-revisions.md"
  },
  "rules": {
    "constitution": ".claude/commands/project.md",
    "coding_standards": "project.md §8 开发规范",
    "documentation": "必须使用work_log和revision_log模板记录"
  },
  "context": {
    "plan": "docs/features/005-rule-library/plan.md",
    "architecture": "docs/features/005-rule-library/decisions.md",
    "related_tasks": ["task-002", "task-003"]
  }
}
```

**CLI通信**（通过开源项目机制）:
```bash
# Designer发送任务给协作者
send_task_to_agent "gemini-terminal-1" task_payload.json

# 协作者确认接收
# （通过开源项目的通信机制）
```

### 4. 活跃度监控机制

**监控脚本**: `scripts/activity_monitor.py`

```python
def monitor_designer_activity():
    """
    监控Designer终端活跃度
    当Designer不活跃时发送激活消息
    """

    while True:
        # 检查Designer终端是否活跃
        if not is_designer_active():
            idle_time = get_idle_time()

            if idle_time > 5 * 60:  # 5分钟无活动
                print("⚠️ Designer终端不活跃，发送激活消息...")

                send_activation_message(
                    "Designer终端检测",
                    "您已经5分钟没有活动，请确认是否需要继续任务？"
                )

        time.sleep(60)  # 每分钟检查一次
```

### 5. 开发-测试-验证循环

```python
def development_test_loop(milestone):
    """
    里程碑开发循环
    """

    max_attempts = 3  # 最多重试3次
    attempt = 0

    while attempt < max_attempts:
        attempt += 1
        print(f"🔄 里程碑 {milestone['name']} 尝试 {attempt}/{max_attempts}")

        # 1. 开发阶段
        for task in milestone['tasks']:
            assign_and_develop(task)

        # 2. 测试阶段
        test_results = run_all_tests(milestone)

        # 3. 验证阶段
        if all_tests_passed(test_results):
            print(f"✅ 里程碑 {milestone['name']} 完成")
            send_email_notification(f"里程碑 {milestone['name']} 已完成")
            return True

        # 4. 失败处理
        print(f"❌ 测试失败，分析原因...")
        failed_tasks = analyze_failures(test_results)

        # 5. 重新plan
        print("🔄 调用plan重新设计失败部分...")
        refined_plan = replan_failed_tasks(failed_tasks)

        # 6. 重新分配任务
        print("📤 重新分配任务...")
        milestone['tasks'] = update_tasks_from_plan(refined_plan)

    # 达到最大尝试次数仍失败
    print(f"❌ 里程碑 {milestone['name']} 在 {max_attempts} 次尝试后仍未完成")

    # 询问Designer决策
    decision = ask_designer_decision()

    if decision == "continue":
        return development_test_loop(milestone)  # 继续尝试
    elif decision == "skip":
        return False  # 跳过此里程碑
    else:
        raise Exception("开发中止")
```

### 6. 邮件通知机制

**触发时机**:
- ✅ 完成每个里程碑
- ✅ 所有任务完成
- ⚠️ 里程碑失败需要重新plan
- ❌ 开发中断或异常

**邮件模板**:
```
主题: [Joto项目] 里程碑1完成 - 规则库管理功能

您好，

项目：规则库管理功能
里程碑：Milestone 1 - 数据库和API层

状态：✅ 已完成
完成时间：2026-01-21 14:30
耗时：3小时

完成任务：
- Task 1: 数据库模型设计 ✅
- Task 2: API接口实现 ✅
- Task 3: 单元测试编写 ✅

测试结果：
- 单元测试：15/15 通过 ✅
- 集成测试：8/8 通过 ✅

下一步：
- 开始 Milestone 2 - 前端UI实现

详细报告：docs/collaborative/task-001/reports/milestone-1-report.md

---
此邮件由Joto协作开发系统自动发送
```

## 开源项目集成

**参考项目**: （用户会提供）

该项目实现了多个AI Terminal（Claude Code/Gemini/Codex）之间的通信和协作机制。

**集成说明**:
```bash
# 1. 安装开源项目
git clone <开源项目URL>
cd <项目目录>
npm install / pip install -r requirements.txt

# 2. 配置协作终端
# 编辑配置文件，添加协作终端信息

# 3. 启动协作开发
/development --collaborate
# skill会自动调用开源项目的通信机制
```

**使用方式**:
- Designer通过开源项目的API发送任务
- 协作者通过API接收任务和上报进度
- 使用开源项目的消息队列机制同步状态

## 产出文档结构

### 单agent开发产出

```
docs/features/{id}-{name}/
├── plan.md                    # 原始plan
├── development/
│   ├── todo.md               # 开发todo清单
│   ├── work-log.md           # 工作日志
│   └── test-results.md       # 测试结果
└── (代码文件)
```

### 多agent协作开发产出

```
docs/collaborative/{task-id}/
├── milestones.md              # 里程碑计划（Designer创建）
├── progress.md                # 总进度（Designer维护）
├── reports/
│   ├── milestone-1-report.md # 里程碑1报告
│   ├── milestone-2-report.md # 里程碑2报告
│   └── final-report.md       # 最终报告
├── tasks/
│   ├── task-001.md           # 任务1文档（Designer创建）
│   ├── task-001-work-log.md  # 任务1工作日志（协作者维护）
│   ├── task-001-revisions.md # 任务1修订记录（协作者维护）
│   ├── task-002.md
│   ├── task-002-work-log.md
│   └── task-002-revisions.md
└── communications/
    ├── messages.log          # 通信记录
    └── decisions.md          # 重要决策记录
```

## 与其他Skill的关系

**前置依赖**:
- ✅ **plan** - 必须先完成plan才能开发

**调用工具**:
- 🔧 **browser-collab** - 浏览器协作plan（可选）
- 🔧 **email-notifier** - 邮件通知
- 🔧 **using-git-worktrees** - Git分支管理
- 🔧 **testing-checklist** - 测试验证

**后续流程**:
- ➡️ **dev-finish** - 标记开发完成
- ➡️ **finishing-branch** - 完成分支合并

## 使用示例

### 示例1: 单agent开发

```bash
$ /development --feature 005

🚀 启动单agent开发: 规则库管理功能

Phase 0: 前置检查
  ✅ Plan已存在: docs/features/005-rule-library/plan.md
  ✅ GitHub仓库已连接

Phase 1: 任务确认
  📋 功能: 规则库管理功能
  📂 Plan: docs/features/005-rule-library/
  💬 确认开始开发？[y/n]: y

Phase 2: 架构/计划/代码了解
  📖 读取plan.md...
  📖 读取project.md...
  📝 创建todo清单（15个任务）...
  🔍 检查当前代码...

Phase 3: 创建GitHub分支
  🌿 创建worktree: feature/005-rule-library
  ✅ 分支已创建并切换

Phase 4: 完成所有代码
  ⏳ Task 1/15: 创建数据库模型...
  ✅ Task 1/15: 完成
  ⏳ Task 2/15: 创建API路由...
  ✅ Task 2/15: 完成
  ...
  ✅ 所有代码已完成

Phase 5: 测试所有代码
  🧪 运行单元测试...
  ✅ 单元测试: 25/25 通过
  🧪 运行集成测试...
  ✅ 集成测试: 12/12 通过

Phase 6: 提交代码至分支
  📝 Git commit...
  📤 推送到远程...
  ✅ 代码已提交到 feature/005-rule-library

✅ 开发完成！

下一步:
  - 运行 /dev-finish 标记任务完成
  - 或运行 /finishing-branch 进行代码审查和合并
```

### 示例2: 多agent协作开发

```bash
$ /development --collaborate --plan docs/features/006-ai-recommendation/

🚀 启动多agent协作开发: 智能推荐系统

Phase 0: 前置检查
  ✅ Plan已存在
  🔍 检查plan完整度...

Phase 2: Plan完整度检查
  ✅ 技术栈明确
  ✅ 架构设计完整
  ✅ 实施步骤具体
  ✅ Plan完整度: 95%

Phase 3: Designer角色转换
  🎯 当前LLM变成Designer
  👔 职责: 项目技术经理

Phase 4: 里程碑划分
  📊 分析plan...
  📊 划分为3个里程碑:
    - Milestone 1: 推荐引擎核心 (3天)
    - Milestone 2: API接口层 (2天)
    - Milestone 3: 前端集成 (2天)
  ✅ 里程碑计划已生成

Phase 5: 任务分发
  📤 Milestone 1 包含 5 个任务
  📤 分配 task-001 给 claude-code-terminal
  📤 分配 task-002 给 gemini-terminal-1
  📤 分配 task-003 给 codex-terminal-1
  ✅ 任务已分发

Phase 6: 开发-测试-验证循环
  🔄 Milestone 1 开始开发...

  ⏳ task-001: 推荐算法实现 (claude-code)
  ⏳ task-002: 数据处理模块 (gemini)
  ⏳ task-003: 缓存层实现 (codex)

  [3小时后]

  ✅ task-001: 完成
  ✅ task-002: 完成
  ✅ task-003: 完成

  🧪 运行测试...
  ✅ 所有测试通过
  ✅ Milestone 1 完成
  📧 已发送邮件通知

  🔄 Milestone 2 开始开发...
  ...

Phase 8: 完成与输出
  ✅ 所有里程碑完成
  📊 生成最终报告...
  📧 发送完成通知

✅ 协作开发完成！

产出:
  - docs/collaborative/collab-006/reports/final-report.md
  - 代码已合并到 feature/006-ai-recommendation
```

## 注意事项

1. **单agent vs 协作开发选择**:
   - 功能简单、周期短 → 单agent
   - 功能复杂、周期长 → 协作开发

2. **Plan完整度要求**:
   - 单agent: 基本完整即可
   - 协作开发: 必须非常完整（技术栈、架构、步骤明确）

3. **协作开发成本**:
   - 需要多个AI Terminal同时运行
   - 有通信和协调开销
   - 适合大型项目

4. **中断恢复**:
   - 单agent: 从中断点继续
   - 协作开发: 使用 `--continue` 参数

5. **活跃度监控**:
   - 只在协作开发时启用
   - 防止Designer终端挂起导致协作停滞

---

**版本**: 1.0.0
**最后更新**: 2026-01-21
**维护者**: Development Team
