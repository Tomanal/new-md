---
name: multi-agent-dev
description: 多agent协作开发 - 长期复杂项目的并行协作开发，支持Designer角色、里程碑管理、开发-测试-验证循环
category: Development
tags: [development, collaboration, multi-agent, designer, milestone]

# 开源项目集成
# 用户会提供并行协作开发的开源项目
# 该项目实现Claude Code/Gemini/Codex之间的通信机制
open_source_project: "待用户提供"

# 工具依赖
tools:
  - email-notifier  # 邮件通知工具
---

# Multi-Agent Development - 多agent协作开发

## 概述

多agent协作开发模式适用于大型复杂功能的长期开发任务。通过Designer角色统筹规划，将整体plan分解为多个里程碑，并将任务分发给多个AI Terminal并行开发，实现高效协作。

## 核心特性

- 🎯 **Designer角色**: 当前LLM自动变成项目技术经理
- 📊 **里程碑管理**: 将plan分解为可验证的里程碑
- 📤 **任务分发**: 将任务分发给Claude Code/Gemini/Codex协作者
- 🔄 **开发-测试-验证循环**: 确保每个里程碑高质量完成
- 📧 **邮件通知**: 里程碑完成时自动通知用户
- 🔍 **活跃度监控**: 监控Designer终端，防止协作停滞

## 适用场景

- ✅ 大型复杂功能
- ✅ 开发周期长（>3天）
- ✅ 需要并行开发多个模块
- ✅ 涉及前后端多层架构
- ✅ 有多个AI Terminal可用

## 前置条件

```bash
# 1. 必须已完成plan（且plan必须非常完整）
ls docs/features/*/plan.md

# 2. Plan完整度要求 ⭐
# - 技术栈明确
# - 架构设计完整
# - 实施步骤具体
# - 可以划分为独立的里程碑

# 3. 已安装并配置开源协作项目
# （用户会提供开源项目）

# 4. 配置多个AI Terminal
# - Claude Code Terminal
# - Gemini Terminal
# - Codex Terminal
```

## 调用方式

```bash
# 从入口skill调用（推荐）
/development --collaborate

# 直接调用
/multi-agent-dev

# 指定plan
/multi-agent-dev --plan docs/features/006-ai-recommendation/

# 继续中断的协作任务
/multi-agent-dev --continue --task collab-006
```

## 完整协作流程

### Phase 0: 前置检查

```python
def check_prerequisites():
    """
    Phase 0: 前置检查

    协作开发的检查比单agent更严格
    """

    print("🔍 Phase 0: 前置检查")

    # 0.1 检测plan存在性
    plan_file = find_plan()
    if not plan_file:
        print("❌ 未找到plan文件")
        print("请先运行: /plan \"功能需求\"")
        return False

    print(f"✅ Plan存在: {plan_file}")

    # 0.2 检查plan完整度 ⭐（协作开发特有）
    print("🔍 检查plan完整度...")

    completeness_score = check_plan_completeness(plan_file)

    print(f"Plan完整度: {completeness_score}%")

    if completeness_score < 80:
        print("❌ Plan不够完整，无法划分里程碑")
        print(f"当前完整度: {completeness_score}%，要求: ≥80%")
        print("")
        print("缺失项:")
        print_missing_items(plan_file)
        return False

    print("✅ Plan完整度满足要求")

    # 0.3 检查开源协作项目
    if not check_collaboration_framework():
        print("❌ 协作框架未配置")
        print("请先安装开源协作项目")
        return False

    print("✅ 协作框架已就绪")

    # 0.4 检查协作终端
    available_agents = get_available_agents()

    if len(available_agents) < 2:
        print(f"❌ 协作终端不足（当前: {len(available_agents)}，要求: ≥2）")
        return False

    print(f"✅ 可用协作终端: {len(available_agents)} 个")
    for agent in available_agents:
        print(f"   - {agent['name']} ({agent['type']})")

    return True


def check_plan_completeness(plan_file):
    """
    检查plan完整度

    评分标准:
    - 技术栈明确: 25分
    - 架构设计完整: 25分
    - 实施步骤具体: 25分
    - 验收标准可测试: 25分
    """

    plan_content = read_file(plan_file)
    score = 0

    # 1. 技术栈明确
    if has_clear_tech_stack(plan_content):
        score += 25
    else:
        print("  ❌ 技术栈不明确")

    # 2. 架构设计完整
    if has_complete_architecture(plan_content):
        score += 25
    else:
        print("  ❌ 架构设计不完整")

    # 3. 实施步骤具体
    if has_detailed_implementation_steps(plan_content):
        score += 25
    else:
        print("  ❌ 实施步骤不具体")

    # 4. 验收标准可测试
    if has_testable_acceptance_criteria(plan_content):
        score += 25
    else:
        print("  ❌ 验收标准不可测试")

    return score
```

### Phase 1: 任务确认

```python
def confirm_task():
    """Phase 1: 任务确认"""

    print("📋 Phase 1: 任务确认")

    # 提取功能信息
    feature_dir = os.path.dirname(plan_file)
    feature_name = extract_feature_name(feature_dir)
    feature_id = extract_feature_id(feature_dir)

    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print(f"功能编号: {feature_id}")
    print(f"功能名称: {feature_name}")
    print(f"Plan目录: {feature_dir}")
    print(f"开发模式: 多agent协作开发 ⭐")
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")

    # 显示plan摘要
    print("")
    print("📖 Plan摘要:")
    display_plan_summary(plan_file)

    # 显示预估
    print("")
    print("📊 预估:")
    estimation = estimate_collaborative_effort(plan_file)
    print(f"   - 预计里程碑数: {estimation['milestones']}")
    print(f"   - 预计任务数: {estimation['tasks']}")
    print(f"   - 预计耗时: {estimation['duration']}")
    print(f"   - 建议协作者数: {estimation['recommended_agents']}")

    # 确认
    confirm = ask_yes_no("确认开始协作开发？")

    if not confirm:
        print("❌ 用户取消协作开发")
        return False

    print("✅ 用户已确认，开始协作开发")
    return True
```

### Phase 2: Plan完整度检查（如不足则强制交互式plan）

```python
def ensure_plan_completeness():
    """
    Phase 2: 确保Plan完整度

    如果plan不够完整，强制启动交互式plan完善需求
    """

    print("🔍 Phase 2: Plan完整度深度检查")

    completeness_score = check_plan_completeness(plan_file)

    if completeness_score >= 80:
        print(f"✅ Plan完整度: {completeness_score}%，满足协作开发要求")
        return True

    print(f"❌ Plan不够完整: {completeness_score}%（要求: ≥80%）")
    print("")
    print("长时间协作开发需要非常明确的plan，因为需要:")
    print("  1. 划分独立的里程碑")
    print("  2. 为每个里程碑分配任务")
    print("  3. 确保每个任务可以独立开发和测试")
    print("")

    # 强制启动交互式plan
    print("🔄 强制启动交互式plan完善需求...")

    # 调用plan skill的交互式模式
    run_interactive_plan(feature_dir)

    # 完善后重新检查
    print("")
    print("🔍 重新检查plan完整度...")
    new_score = check_plan_completeness(plan_file)

    if new_score >= 80:
        print(f"✅ Plan已完善: {new_score}%")
        return True
    else:
        print(f"❌ Plan仍不够完整: {new_score}%")
        print("请手动完善plan后再运行协作开发")
        return False


def run_interactive_plan(feature_dir):
    """调用plan skill的交互式模式完善需求"""

    # 调用plan skill
    result = subprocess.run(
        ["claude", "skill", "run", "plan", "--interactive", "--refine", feature_dir],
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        print("❌ 交互式plan失败")
        raise Exception("无法完善plan")
```

### Phase 3: Designer角色转换

```python
def transform_to_designer():
    """
    Phase 3: Designer角色转换

    当前LLM自动变成Designer（项目技术经理）
    """

    print("🎯 Phase 3: Designer角色转换")
    print("")
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print("当前LLM角色转换:")
    print(f"  原角色: Developer")
    print(f"  新角色: Designer（项目技术经理）")
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print("")
    print("Designer职责:")
    print("  ✅ 划分里程碑")
    print("  ✅ 分配任务")
    print("  ✅ 监控进度")
    print("  ✅ 协调协作者")
    print("  ✅ 维护总进度文档")
    print("  ✅ 处理冲突和问题")
    print("  ✅ 验证里程碑完成")
    print("")

    # 创建协作任务目录
    collab_task_id = generate_collab_task_id(feature_id)
    collab_dir = f"docs/collaborative/{collab_task_id}"

    os.makedirs(f"{collab_dir}/tasks", exist_ok=True)
    os.makedirs(f"{collab_dir}/reports", exist_ok=True)
    os.makedirs(f"{collab_dir}/communications", exist_ok=True)

    print(f"✅ 协作任务目录已创建: {collab_dir}")

    # 读取plan
    plan_content = read_file(plan_file)

    # 读取架构
    architecture = read_file(f"{feature_dir}/decisions.md")

    # 读取宪章
    constitution = read_file(".claude/commands/project.md")

    # Designer上下文
    designer_context = {
        "role": "Designer",
        "task_id": collab_task_id,
        "feature": feature_name,
        "plan": plan_content,
        "architecture": architecture,
        "constitution": constitution,
        "collab_dir": collab_dir
    }

    # 保存Designer上下文
    save_json(f"{collab_dir}/designer_context.json", designer_context)

    print("✅ Designer角色转换完成")

    return designer_context
```

### Phase 4: 里程碑划分

```python
def divide_into_milestones(designer_context):
    """
    Phase 4: 里程碑划分

    Designer分析plan，划分为多个可验证的里程碑
    """

    print("📊 Phase 4: 里程碑划分")

    plan_content = designer_context["plan"]
    architecture = designer_context["architecture"]

    # LLM分析plan生成里程碑
    prompt = f"""
你是项目技术经理（Designer），负责将整体plan划分为里程碑。

## Plan
{plan_content}

## 架构设计
{architecture}

请将这个功能划分为多个里程碑（Milestone），每个里程碑应该:
1. 功能相对独立
2. 可以独立测试和验证
3. 有明确的完成标准
4. 耗时合理（1-3天）

对每个里程碑，还需要划分具体的子任务（Task），每个任务:
1. 可以分配给一个协作者
2. 有明确的输入和输出
3. 耗时合理（2-6小时）

输出JSON格式:
{{
  "milestones": [
    {{
      "id": "milestone-1",
      "name": "里程碑1名称",
      "description": "详细描述",
      "estimated_days": 3,
      "success_criteria": ["标准1", "标准2"],
      "tasks": [
        {{
          "id": "task-001",
          "name": "任务名称",
          "description": "详细描述",
          "type": "backend|frontend|database|testing|documentation",
          "estimated_hours": 4,
          "dependencies": ["task-xxx"],
          "required_skills": ["Python", "FastAPI"]
        }}
      ]
    }}
  ]
}}
"""

    milestones_data = call_llm(prompt, output_format="json")

    # 保存里程碑计划
    save_milestones_plan(milestones_data, designer_context["collab_dir"])

    # 显示里程碑
    print("")
    print("📊 里程碑规划:")
    for milestone in milestones_data["milestones"]:
        print(f"\n{milestone['id']}: {milestone['name']}")
        print(f"  预计: {milestone['estimated_days']} 天")
        print(f"  任务数: {len(milestone['tasks'])} 个")
        print(f"  成功标准:")
        for criteria in milestone['success_criteria']:
            print(f"    - {criteria}")

    total_tasks = sum(len(m['tasks']) for m in milestones_data['milestones'])
    print(f"\n总计: {len(milestones_data['milestones'])} 个里程碑，{total_tasks} 个任务")

    return milestones_data


def save_milestones_plan(milestones_data, collab_dir):
    """保存里程碑计划为Markdown文档"""

    md_content = f"""# 里程碑计划

**功能**: {feature_name}
**创建时间**: {datetime.now()}
**Designer**: {get_current_llm_name()}

## 里程碑概览

"""

    for milestone in milestones_data["milestones"]:
        md_content += f"""
### {milestone['id']}: {milestone['name']}

**描述**: {milestone['description']}
**预计耗时**: {milestone['estimated_days']} 天
**任务数**: {len(milestone['tasks'])} 个

**成功标准**:
"""
        for criteria in milestone['success_criteria']:
            md_content += f"- {criteria}\n"

        md_content += "\n**任务列表**:\n\n"

        for task in milestone['tasks']:
            md_content += f"""
#### {task['id']}: {task['name']}

- **类型**: {task['type']}
- **预计耗时**: {task['estimated_hours']} 小时
- **依赖**: {', '.join(task['dependencies']) if task['dependencies'] else '无'}
- **技能要求**: {', '.join(task['required_skills'])}

**描述**: {task['description']}

---
"""

    write_file(f"{collab_dir}/milestones.md", md_content)

    # 同时保存JSON
    save_json(f"{collab_dir}/milestones.json", milestones_data)
```

### Phase 5: 任务分发

```python
def dispatch_tasks(milestones_data, designer_context):
    """
    Phase 5: 任务分发

    Designer将任务分配给协作者
    """

    print("📤 Phase 5: 任务分发")

    collab_dir = designer_context["collab_dir"]
    available_agents = get_available_agents()

    # 为每个里程碑的任务分配协作者
    for milestone in milestones_data["milestones"]:
        print(f"\n📊 {milestone['name']}")

        for task in milestone['tasks']:
            # 根据任务类型和技能选择最合适的协作者
            assigned_agent = select_best_agent(task, available_agents)

            task['assignee'] = assigned_agent['name']
            task['assignee_type'] = assigned_agent['type']

            print(f"  📤 {task['id']}: {task['name']}")
            print(f"     → 分配给: {assigned_agent['name']} ({assigned_agent['type']})")

            # 生成任务文档
            create_task_document(task, milestone, designer_context)

            # 发送任务给协作者
            send_task_to_agent(task, assigned_agent, designer_context)

    print("\n✅ 所有任务已分发")


def create_task_document(task, milestone, designer_context):
    """
    创建任务文档

    包含任务详情、工作日志模板、修订记录模板
    """

    collab_dir = designer_context["collab_dir"]
    task_id = task["id"]

    # 1. 任务文档
    task_doc = f"""# {task['name']}

**任务编号**: {task_id}
**所属里程碑**: {milestone['id']} - {milestone['name']}
**分配给**: {task['assignee']} ({task['assignee_type']})
**预计耗时**: {task['estimated_hours']} 小时
**依赖任务**: {', '.join(task['dependencies']) if task['dependencies'] else '无'}

## 任务描述

{task['description']}

## 技能要求

{', '.join(task['required_skills'])}

## 实施要点

（根据plan和架构提取）

{extract_implementation_points(task, designer_context)}

## 输入

（上游任务的输出或现有代码）

{extract_task_inputs(task, designer_context)}

## 输出

（这个任务需要产出什么）

{extract_task_outputs(task, designer_context)}

## 验收标准

{extract_acceptance_criteria(task, milestone)}

## 参考资料

- Plan文档: {designer_context['feature']}/plan.md
- 架构设计: {designer_context['feature']}/decisions.md
- 项目宪章: .claude/commands/project.md §8 开发规范

## 文档要求

协作者必须维护以下文档:

1. **工作日志**: {task_id}-work-log.md
   - 记录开发过程、决策、遇到的问题
   - 使用提供的模板

2. **修订记录**: {task_id}-revisions.md
   - 记录代码变更历史
   - 使用提供的模板
"""

    write_file(f"{collab_dir}/tasks/{task_id}.md", task_doc)

    # 2. 工作日志模板
    work_log_template = f"""# {task['name']} - 工作日志

**任务**: {task_id}
**协作者**: {task['assignee']}

---

## [日期] 工作记录

### 本次工作内容

（描述本次完成的工作）

### 实现决策

（记录重要的技术决策和理由）

### 遇到的问题

（记录遇到的问题和解决方法）

### 下一步计划

（下次工作的计划）

---

（每次工作时复制上面的模板添加新记录）
"""

    write_file(f"{collab_dir}/tasks/{task_id}-work-log.md", work_log_template)

    # 3. 修订记录模板
    revision_template = f"""# {task['name']} - 修订记录

**任务**: {task_id}
**协作者**: {task['assignee']}

---

## [日期] Revision #N

### 变更概述

（简要描述本次变更的目的）

### 变更文件

- `path/to/file1.py` - 新建/修改/删除
- `path/to/file2.js` - 新建/修改/删除

### 详细说明

（详细说明每个文件的变更内容）

### 测试

（本次变更相关的测试）

- 单元测试: X/Y 通过
- 集成测试: X/Y 通过

---

（每次提交代码时添加新的修订记录）
"""

    write_file(f"{collab_dir}/tasks/{task_id}-revisions.md", revision_template)


def send_task_to_agent(task, agent, designer_context):
    """
    通过开源协作框架发送任务给协作者

    使用开源项目的通信API
    """

    collab_dir = designer_context["collab_dir"]
    task_id = task["id"]

    task_payload = {
        "task_id": task_id,
        "task_name": task["name"],
        "assignee": agent["name"],
        "documents": {
            "task_doc": f"{collab_dir}/tasks/{task_id}.md",
            "work_log": f"{collab_dir}/tasks/{task_id}-work-log.md",
            "revision_log": f"{collab_dir}/tasks/{task_id}-revisions.md"
        },
        "context": {
            "plan": f"{designer_context['feature']}/plan.md",
            "architecture": f"{designer_context['feature']}/decisions.md",
            "constitution": ".claude/commands/project.md"
        },
        "requirements": {
            "follow_constitution": True,
            "maintain_work_log": True,
            "maintain_revision_log": True,
            "run_tests": True
        }
    }

    # 调用开源项目的通信API
    # （具体实现取决于用户提供的开源项目）
    collaboration_framework.send_task(agent["id"], task_payload)

    # 记录通信
    log_communication(f"Task {task_id} dispatched to {agent['name']}", collab_dir)
```

### Phase 6: 开发-测试-验证循环

```python
def development_test_loop(milestones_data, designer_context):
    """
    Phase 6: 开发-测试-验证循环

    对每个里程碑执行: 开发 → 测试 → 验证 → (失败则)重新plan → 继续开发
    """

    print("🔄 Phase 6: 开发-测试-验证循环")

    collab_dir = designer_context["collab_dir"]

    for milestone_idx, milestone in enumerate(milestones_data["milestones"], 1):
        print(f"\n{'='*60}")
        print(f"📊 Milestone {milestone_idx}/{len(milestones_data['milestones'])}: {milestone['name']}")
        print(f"{'='*60}\n")

        milestone_completed = False
        attempt = 0
        max_attempts = 3

        while not milestone_completed and attempt < max_attempts:
            attempt += 1
            print(f"🔄 尝试 {attempt}/{max_attempts}")

            # 6.1 等待所有任务完成
            wait_for_milestone_completion(milestone, designer_context)

            # 6.2 运行测试
            print("\n🧪 运行里程碑测试...")
            test_results = run_milestone_tests(milestone, designer_context)

            # 6.3 验证里程碑
            if validate_milestone_completion(milestone, test_results):
                print(f"✅ {milestone['name']} 完成")
                milestone_completed = True

                # 生成里程碑报告
                generate_milestone_report(milestone, test_results, designer_context)

                # 发送邮件通知
                send_milestone_notification(milestone, designer_context)

            else:
                print(f"❌ {milestone['name']} 验证失败")

                # 6.4 分析失败原因
                failed_tasks = analyze_test_failures(test_results, milestone)

                print(f"\n失败任务: {len(failed_tasks)} 个")
                for task_id in failed_tasks:
                    print(f"  - {task_id}")

                # 6.5 Designer决策
                if attempt < max_attempts:
                    print(f"\n🔄 调用plan重新设计失败部分...")

                    # 重新plan失败的部分
                    refined_tasks = replan_failed_tasks(failed_tasks, designer_context)

                    # 更新里程碑任务
                    milestone['tasks'] = update_milestone_tasks(
                        milestone['tasks'],
                        refined_tasks
                    )

                    # 重新分发任务
                    print("📤 重新分发任务...")
                    dispatch_updated_tasks(refined_tasks, designer_context)
                else:
                    print(f"\n❌ 达到最大尝试次数 ({max_attempts})")

                    # 询问Designer决策
                    decision = ask_designer_decision(milestone)

                    if decision == "continue":
                        max_attempts += 1  # 允许继续尝试
                    elif decision == "skip":
                        print(f"⏭️  跳过 {milestone['name']}")
                        break
                    else:
                        raise Exception("协作开发中止")

        if not milestone_completed:
            print(f"⚠️  {milestone['name']} 未完成")
            # 记录未完成的里程碑
            log_incomplete_milestone(milestone, collab_dir)


def wait_for_milestone_completion(milestone, designer_context):
    """
    等待里程碑的所有任务完成

    监控协作者的进度
    """

    print(f"\n⏳ 等待 {len(milestone['tasks'])} 个任务完成...")

    tasks_status = {}
    for task in milestone['tasks']:
        tasks_status[task['id']] = "in_progress"

    # 持续监控
    while True:
        # 检查每个任务的状态
        for task in milestone['tasks']:
            current_status = check_task_status(task, designer_context)

            if current_status != tasks_status[task['id']]:
                tasks_status[task['id']] = current_status
                print(f"  {task['id']}: {current_status}")

        # 检查是否全部完成
        if all(status == "completed" for status in tasks_status.values()):
            print("\n✅ 所有任务已完成")
            break

        # 等待一段时间后继续检查
        time.sleep(60)  # 每分钟检查一次


def run_milestone_tests(milestone, designer_context):
    """
    运行里程碑相关的所有测试
    """

    test_results = {
        "milestone": milestone['id'],
        "timestamp": datetime.now().isoformat(),
        "unit_tests": {},
        "integration_tests": {},
        "e2e_tests": {}
    }

    # 1. 单元测试
    print("  🧪 运行单元测试...")
    for task in milestone['tasks']:
        task_tests = run_task_unit_tests(task)
        test_results["unit_tests"][task['id']] = task_tests

    # 2. 集成测试
    print("  🧪 运行集成测试...")
    integration_results = run_integration_tests(milestone)
    test_results["integration_tests"] = integration_results

    # 3. E2E测试（如果需要）
    if milestone.get('requires_e2e', False):
        print("  🧪 运行E2E测试...")
        e2e_results = run_e2e_tests(milestone)
        test_results["e2e_tests"] = e2e_results

    return test_results


def replan_failed_tasks(failed_tasks, designer_context):
    """
    重新plan失败的任务

    Designer调用plan skill重新设计
    """

    print("🔄 重新plan失败任务...")

    # 分析失败原因
    failure_analysis = analyze_failure_reasons(failed_tasks, designer_context)

    # 调用plan进行重新设计
    refined_plan = call_plan_for_refinement(
        failure_analysis,
        designer_context['plan'],
        designer_context['architecture']
    )

    # 从refined plan生成新任务
    refined_tasks = generate_tasks_from_refined_plan(refined_plan)

    return refined_tasks
```

### Phase 7: 里程碑验证

```python
def validate_milestone_completion(milestone, test_results):
    """
    验证里程碑是否完成

    检查成功标准是否满足
    """

    print(f"\n✔️  验证 {milestone['name']}...")

    # 1. 所有测试通过
    all_tests_passed = (
        all(t['passed'] for t in test_results['unit_tests'].values()) and
        test_results['integration_tests']['passed'] and
        (test_results['e2e_tests']['passed'] if test_results['e2e_tests'] else True)
    )

    if not all_tests_passed:
        print("  ❌ 测试未全部通过")
        return False

    # 2. 成功标准验证
    for criteria in milestone['success_criteria']:
        if not verify_success_criteria(criteria, milestone):
            print(f"  ❌ 未满足: {criteria}")
            return False

    print("  ✅ 所有验收标准满足")
    return True


def generate_milestone_report(milestone, test_results, designer_context):
    """生成里程碑完成报告"""

    collab_dir = designer_context["collab_dir"]
    report_file = f"{collab_dir}/reports/{milestone['id']}-report.md"

    report = f"""# {milestone['name']} - 完成报告

**里程碑**: {milestone['id']}
**完成时间**: {datetime.now()}
**耗时**: {calculate_milestone_duration(milestone)}

## 任务完成情况

"""

    for task in milestone['tasks']:
        report += f"""
### {task['id']}: {task['name']}

- **协作者**: {task['assignee']}
- **状态**: ✅ 完成
- **工作日志**: tasks/{task['id']}-work-log.md
- **修订记录**: tasks/{task['id']}-revisions.md
"""

    report += f"""

## 测试结果

### 单元测试

"""

    for task_id, result in test_results['unit_tests'].items():
        report += f"- {task_id}: {result['passed_count']}/{result['total_count']} 通过\n"

    report += f"""

### 集成测试

- 通过: {test_results['integration_tests']['passed_count']}/{test_results['integration_tests']['total_count']}

## 成功标准验证

"""

    for criteria in milestone['success_criteria']:
        report += f"- ✅ {criteria}\n"

    report += """

## 下一步

（下一个里程碑或完成）

"""

    write_file(report_file, report)
    print(f"✅ 报告已生成: {report_file}")


def send_milestone_notification(milestone, designer_context):
    """发送里程碑完成邮件通知"""

    print("📧 发送邮件通知...")

    subject = f"[{designer_context['feature']}] {milestone['name']} 已完成"

    body = f"""
您好，

项目：{designer_context['feature']}
里程碑：{milestone['name']}

状态：✅ 已完成
完成时间：{datetime.now().strftime("%Y-%m-%d %H:%M")}

完成任务：
"""

    for task in milestone['tasks']:
        body += f"- {task['name']} ✅ (协作者: {task['assignee']})\n"

    body += f"""

详细报告：{designer_context['collab_dir']}/reports/{milestone['id']}-report.md

---
此邮件由协作开发系统自动发送
"""

    # 调用email-notifier工具
    send_email(
        subject=subject,
        body=body,
        attachments=[f"{designer_context['collab_dir']}/reports/{milestone['id']}-report.md"]
    )

    print("✅ 邮件已发送")
```

### Phase 8: 完成与输出

```python
def finalize_collaboration(milestones_data, designer_context):
    """
    Phase 8: 完成与输出

    所有里程碑完成后的最终处理
    """

    print("✅ Phase 8: 完成与输出")

    collab_dir = designer_context["collab_dir"]

    # 8.1 生成最终报告
    print("📊 生成最终报告...")
    generate_final_report(milestones_data, designer_context)

    # 8.2 更新总进度文档
    print("📝 更新总进度文档...")
    update_progress_document(designer_context)

    # 8.3 发送完成通知
    print("📧 发送完成通知...")
    send_completion_notification(designer_context)

    # 8.4 清理临时文件
    print("🧹 清理临时文件...")
    cleanup_temp_files(collab_dir)

    print("")
    print("✅ 协作开发完成！")
    print(f"\n产出:")
    print(f"  - 最终报告: {collab_dir}/reports/final-report.md")
    print(f"  - 里程碑报告: {collab_dir}/reports/milestone-*-report.md")
    print(f"  - 任务文档: {collab_dir}/tasks/")
    print(f"  - 通信记录: {collab_dir}/communications/")


def generate_final_report(milestones_data, designer_context):
    """生成最终协作开发报告"""

    collab_dir = designer_context["collab_dir"]
    report_file = f"{collab_dir}/reports/final-report.md"

    report = f"""# {designer_context['feature']} - 协作开发完成报告

**任务ID**: {designer_context['task_id']}
**开始时间**: {get_collaboration_start_time(collab_dir)}
**完成时间**: {datetime.now()}
**总耗时**: {calculate_total_duration(collab_dir)}

## 项目概览

**功能**: {designer_context['feature']}
**Designer**: {get_current_llm_name()}
**协作者数**: {get_collaborators_count(milestones_data)}
**里程碑数**: {len(milestones_data['milestones'])}
**总任务数**: {sum(len(m['tasks']) for m in milestones_data['milestones'])}

## 里程碑完成情况

"""

    for idx, milestone in enumerate(milestones_data['milestones'], 1):
        report += f"""
### {idx}. {milestone['name']}

- **预计耗时**: {milestone['estimated_days']} 天
- **实际耗时**: {get_milestone_actual_duration(milestone, collab_dir)} 天
- **任务数**: {len(milestone['tasks'])} 个
- **状态**: ✅ 完成
- **报告**: reports/{milestone['id']}-report.md
"""

    report += """

## 协作者贡献

"""

    collaborators = get_all_collaborators(milestones_data)
    for collaborator in collaborators:
        stats = calculate_collaborator_stats(collaborator, milestones_data)
        report += f"""
### {collaborator['name']} ({collaborator['type']})

- **完成任务**: {stats['completed_tasks']} 个
- **代码行数**: +{stats['lines_added']}/-{stats['lines_deleted']}
- **提交次数**: {stats['commits']} 次
"""

    report += """

## 技术栈

（从plan中提取）

## 成果

- 代码已合并到主分支
- 所有测试通过
- 文档已完善

## 总结

（Designer总结）

"""

    write_file(report_file, report)
```

## 活跃度监控

```python
# scripts/activity_monitor.py

def monitor_designer_activity(designer_context):
    """
    监控Designer终端活跃度

    当Designer不活跃时发送激活消息
    """

    collab_dir = designer_context["collab_dir"]
    idle_threshold = 5 * 60  # 5分钟

    while True:
        # 检查Designer终端是否活跃
        idle_time = get_designer_idle_time()

        if idle_time > idle_threshold:
            print(f"⚠️  Designer终端不活跃 ({idle_time//60} 分钟)")

            # 发送激活消息
            send_designer_activation_message(
                "Designer终端检测",
                f"您已经 {idle_time//60} 分钟没有活动，请确认是否需要继续任务？"
            )

            # 记录日志
            log_activity_warning(collab_dir, idle_time)

        time.sleep(60)  # 每分钟检查一次


def get_designer_idle_time():
    """获取Designer终端空闲时间"""
    # 实现取决于具体环境
    # 可以检查最后一次文件修改时间、命令执行时间等
    pass
```

## 继续中断的协作任务

```bash
# 继续协作开发
/multi-agent-dev --continue --task collab-006

# 流程:
# 1. 读取协作任务上下文
# 2. 恢复Designer角色
# 3. 检查当前进度
# 4. 从中断的里程碑继续
```

---

**版本**: 1.0.0
**最后更新**: 2026-01-21
**维护者**: Development Team
