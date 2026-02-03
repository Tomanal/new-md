---
name: dev-finish
description: 标记开发完成 - 将任务置为完成状态并更新总进度文档
category: Development
tags: [development, completion, progress, tracking]
---

# Dev Finish - 标记开发完成

## 概述

当用户认为某个功能开发完成时，使用此skill标记任务完成状态，并自动更新项目总进度文档。

## 使用时机

- ✅ 所有代码已完成
- ✅ 所有测试已通过
- ✅ 代码已提交到feature分支
- ✅ 准备进入代码审查或合并阶段

## 调用方式

```bash
# 标记当前任务完成
/dev-finish

# 指定任务编号
/dev-finish --task 005

# 指定任务名称
/dev-finish --feature rule-library-management
```

## 执行流程

### Step 1: 识别当前任务

```python
def identify_current_task(task_id=None, feature_name=None):
    """
    识别当前正在进行的任务

    优先级:
    1. 用户指定的task_id
    2. 用户指定的feature_name
    3. 自动检测当前分支对应的任务
    4. 查找最近修改的feature目录
    """

    if task_id:
        # 根据task_id查找
        feature_dir = find_feature_by_id(task_id)
    elif feature_name:
        # 根据feature_name查找
        feature_dir = find_feature_by_name(feature_name)
    else:
        # 自动检测
        # 1. 检查当前Git分支
        current_branch = get_current_git_branch()
        if current_branch.startswith("feature/"):
            # 从分支名提取feature_id
            feature_id = extract_feature_id_from_branch(current_branch)
            feature_dir = find_feature_by_id(feature_id)
        else:
            # 2. 查找最近修改的feature目录
            feature_dir = find_most_recent_feature()

    if not feature_dir:
        print("❌ 未找到任务")
        return None

    return feature_dir


def find_feature_by_id(feature_id):
    """根据feature ID查找feature目录"""
    features = glob.glob(f"docs/features/{feature_id}-*/")
    if features:
        return features[0].rstrip("/")
    return None


def find_most_recent_feature():
    """查找最近修改的feature目录"""
    features = glob.glob("docs/features/*/")
    if not features:
        return None

    # 按修改时间排序
    features_with_mtime = [
        (f, os.path.getmtime(f))
        for f in features
    ]
    features_with_mtime.sort(key=lambda x: x[1], reverse=True)

    return features_with_mtime[0][0].rstrip("/")
```

### Step 2: 展示任务信息并确认

```python
def confirm_task_completion(feature_dir):
    """展示任务信息并请用户确认"""

    # 提取任务信息
    feature_id = extract_feature_id(feature_dir)
    feature_name = extract_feature_name(feature_dir)

    # 读取plan
    plan_file = f"{feature_dir}/plan.md"
    if os.path.exists(plan_file):
        plan_summary = extract_plan_summary(plan_file)
    else:
        plan_summary = "未找到plan文档"

    # 读取开发状态
    dev_dir = f"{feature_dir}/development"
    if os.path.exists(f"{dev_dir}/completion-report.md"):
        completion_report = read_file(f"{dev_dir}/completion-report.md")
    else:
        completion_report = "未找到完成报告"

    # 显示信息
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print("📋 任务信息")
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print(f"功能编号: {feature_id}")
    print(f"功能名称: {feature_name}")
    print(f"功能目录: {feature_dir}")
    print("")
    print("Plan摘要:")
    print(plan_summary)
    print("")
    print("完成报告:")
    print(completion_report)
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print("")

    # 确认
    confirm = input("确认标记此任务为完成？[y/n]: ")

    return confirm.lower() == "y"
```

### Step 3: 更新任务状态

```python
def mark_task_as_completed(feature_dir):
    """将任务标记为完成状态"""

    feature_id = extract_feature_id(feature_dir)

    # 1. 在feature目录创建完成标记
    completion_marker = f"{feature_dir}/.completed"

    completion_data = {
        "completed_at": datetime.now().isoformat(),
        "completed_by": get_current_llm_name(),
        "status": "completed"
    }

    write_json(completion_marker, completion_data)
    print(f"✅ 已创建完成标记: {completion_marker}")

    # 2. 更新feature/README.md（如果存在）
    readme_file = f"{feature_dir}/README.md"
    if os.path.exists(readme_file):
        update_readme_status(readme_file, "completed")
        print(f"✅ 已更新README状态")

    # 3. 创建完成摘要
    create_completion_summary(feature_dir)
```

### Step 4: 更新总进度文档

```python
def update_progress_document(feature_dir):
    """更新项目总进度文档"""

    progress_file = "docs/PROGRESS.md"

    # 如果进度文档不存在，创建一个
    if not os.path.exists(progress_file):
        create_initial_progress_document()

    # 读取当前进度
    progress_content = read_file(progress_file)

    # 提取任务信息
    feature_id = extract_feature_id(feature_dir)
    feature_name = extract_feature_name(feature_dir)

    # 检查任务是否已在进度文档中
    if feature_id in progress_content:
        # 更新现有任务状态
        progress_content = update_existing_task_in_progress(
            progress_content,
            feature_id,
            "completed"
        )
    else:
        # 添加新任务到完成列表
        progress_content = add_completed_task_to_progress(
            progress_content,
            feature_id,
            feature_name
        )

    # 写回进度文档
    write_file(progress_file, progress_content)

    print(f"✅ 已更新总进度文档: {progress_file}")


def add_completed_task_to_progress(progress_content, feature_id, feature_name):
    """在进度文档中添加已完成的任务"""

    # 查找"已完成"部分
    completed_section_pattern = r'## 已完成功能\n\n(.*?)(?=\n## |\Z)'
    match = re.search(completed_section_pattern, progress_content, re.DOTALL)

    if match:
        # 已有"已完成"部分，添加到列表
        completed_section = match.group(1)

        new_entry = f"- [{feature_id}] {feature_name} - 完成于 {datetime.now().strftime('%Y-%m-%d')}\n"

        # 插入到部分末尾
        updated_section = completed_section + new_entry

        progress_content = progress_content.replace(
            match.group(0),
            f"## 已完成功能\n\n{updated_section}"
        )
    else:
        # 没有"已完成"部分，创建一个
        new_section = f"""

## 已完成功能

- [{feature_id}] {feature_name} - 完成于 {datetime.now().strftime('%Y-%m-%d')}
"""

        # 添加到文档末尾
        progress_content += new_section

    return progress_content


def update_existing_task_in_progress(progress_content, feature_id, new_status):
    """更新进度文档中已有任务的状态"""

    # 查找任务行
    # 格式: - [005] 规则库管理功能 - 进行中
    pattern = rf'- \[{feature_id}\] (.+?) - (.+?)$'

    def replacement(match):
        task_name = match.group(1)
        if new_status == "completed":
            return f"- [{feature_id}] {task_name} - 完成于 {datetime.now().strftime('%Y-%m-%d')}"
        else:
            return f"- [{feature_id}] {task_name} - {new_status}"

    updated_content = re.sub(pattern, replacement, progress_content, flags=re.MULTILINE)

    return updated_content


def create_initial_progress_document():
    """创建初始进度文档"""

    initial_content = """# 项目进度

## 项目概览

**项目名称**: （项目名称）
**最后更新**: {datetime}

## 进行中功能

（暂无）

## 已完成功能

（暂无）

## 计划中功能

（暂无）

## 里程碑

### 里程碑 1

- 目标: （描述）
- 状态: 进行中
- 预计完成: （日期）

---

**维护说明**: 此文档由dev-finish自动更新
""".format(datetime=datetime.now().strftime("%Y-%m-%d"))

    write_file("docs/PROGRESS.md", initial_content)
```

### Step 5: 生成完成摘要

```python
def create_completion_summary(feature_dir):
    """生成任务完成摘要"""

    feature_id = extract_feature_id(feature_dir)
    feature_name = extract_feature_name(feature_dir)

    # 收集完成信息
    summary_data = {
        "feature_id": feature_id,
        "feature_name": feature_name,
        "completed_at": datetime.now().isoformat(),
        "completed_by": get_current_llm_name()
    }

    # 读取开发数据
    dev_dir = f"{feature_dir}/development"

    if os.path.exists(dev_dir):
        # 读取todo完成情况
        todo_file = f"{dev_dir}/todo.md"
        if os.path.exists(todo_file):
            summary_data["total_tasks"] = count_tasks_in_todo(todo_file)
            summary_data["completed_tasks"] = count_completed_tasks_in_todo(todo_file)

        # 读取测试结果
        test_results_file = f"{dev_dir}/test-results.md"
        if os.path.exists(test_results_file):
            summary_data["test_results"] = extract_test_summary(test_results_file)

        # 读取Git统计
        summary_data["git_stats"] = get_git_statistics(feature_id)

    # 生成摘要文档
    summary_md = f"""# {feature_name} - 完成摘要

**功能编号**: {feature_id}
**完成时间**: {datetime.now().strftime('%Y-%m-%d %H:%M')}
**完成者**: {summary_data['completed_by']}

## 开发统计

- **总任务数**: {summary_data.get('total_tasks', 'N/A')}
- **完成任务数**: {summary_data.get('completed_tasks', 'N/A')}

## 测试结果

{format_test_summary(summary_data.get('test_results', {}))}

## 代码统计

{format_git_stats(summary_data.get('git_stats', {}))}

## 产出文档

- Plan: [plan.md](plan.md)
- Spec: [spec.md](spec.md)
- 架构设计: [decisions.md](decisions.md)
- 开发记录: [development/](development/)

## 状态

✅ 开发完成

## 下一步

- 代码审查: /finishing-branch
- 或直接合并到主分支

---

**生成时间**: {datetime.now()}
"""

    summary_file = f"{feature_dir}/COMPLETION_SUMMARY.md"
    write_file(summary_file, summary_md)

    print(f"✅ 已生成完成摘要: {summary_file}")
```

### Step 6: 显示完成信息

```bash
echo "✅ 任务标记完成"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "任务: $feature_name"
echo "编号: $feature_id"
echo "完成时间: $(date)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "产出:"
echo "  - 完成标记: $feature_dir/.completed"
echo "  - 完成摘要: $feature_dir/COMPLETION_SUMMARY.md"
echo "  - 总进度更新: docs/PROGRESS.md"
echo ""
echo "下一步:"
echo "  - /finishing-branch - 完成分支并合并"
echo "  - 或手动进行代码审查"
```

## 产出文件

### `.completed` 标记文件

```json
{
  "completed_at": "2026-01-21T14:30:00",
  "completed_by": "Claude Sonnet 4.5",
  "status": "completed"
}
```

### `COMPLETION_SUMMARY.md` 完成摘要

```markdown
# 规则库管理功能 - 完成摘要

**功能编号**: 005
**完成时间**: 2026-01-21 14:30
**完成者**: Claude Sonnet 4.5

## 开发统计

- **总任务数**: 15
- **完成任务数**: 15

## 测试结果

- 单元测试: 25/25 通过 ✅
- 集成测试: 12/12 通过 ✅

## 代码统计

- 新增文件: 12 个
- 修改文件: 8 个
- 新增代码: +850 行
- 删除代码: -120 行
- 提交次数: 6 次

## 状态

✅ 开发完成
```

### `docs/PROGRESS.md` 更新示例

```markdown
# 项目进度

## 已完成功能

- [005] 规则库管理功能 - 完成于 2026-01-21
- [004] 用户权限系统 - 完成于 2026-01-18
- [003] 文件上传功能 - 完成于 2026-01-15
```

## 与其他Skill的关系

**前置依赖**:
- ✅ **development** (single-agent-dev 或 multi-agent-dev) - 开发已完成

**后续流程**:
- ➡️ **finishing-branch** - 完成分支并合并

## 核心脚本

### `scripts/mark_complete.py`

```python
#!/usr/bin/env python3
"""
标记开发完成主脚本
"""

import os
import sys
import json
import re
from datetime import datetime
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description="标记开发完成")
    parser.add_argument("--task", help="任务编号")
    parser.add_argument("--feature", help="功能名称")

    args = parser.parse_args()

    # Step 1: 识别当前任务
    feature_dir = identify_current_task(args.task, args.feature)

    if not feature_dir:
        print("❌ 未找到任务")
        sys.exit(1)

    # Step 2: 确认
    if not confirm_task_completion(feature_dir):
        print("❌ 用户取消")
        sys.exit(0)

    # Step 3: 标记完成
    mark_task_as_completed(feature_dir)

    # Step 4: 更新总进度
    update_progress_document(feature_dir)

    # Step 5: 生成完成摘要
    create_completion_summary(feature_dir)

    # Step 6: 显示完成信息
    display_completion_info(feature_dir)

if __name__ == "__main__":
    main()
```

---

**版本**: 1.0.0
**最后更新**: 2026-01-21
**维护者**: Development Team
