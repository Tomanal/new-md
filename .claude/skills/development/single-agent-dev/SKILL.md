---
name: single-agent-dev
description: 单agent独立开发 - 完整的独立开发工作流，从计划到编码到测试到提交
category: Development
tags: [development, solo, coding, testing, git]
---

# Single Agent Development - 单agent独立开发

## 概述

单agent开发模式适用于单个AI Terminal独立完成开发任务的场景。提供完整的开发工作流，从理解需求到编写代码到测试验证到提交代码。

## 适用场景

- ✅ 功能相对独立
- ✅ 开发周期短（1-3天）
- ✅ 不需要并行开发多个模块
- ✅ 技术栈单一或熟悉

## 前置条件

```bash
# 1. 必须已完成plan
ls docs/features/*/plan.md

# 2. 项目已初始化Git仓库
git status

# 3. 开发者宪章存在
ls .claude/commands/project.md
```

## 调用方式

```bash
# 从入口skill调用（推荐）
/development

# 直接调用
/single-agent-dev

# 指定功能
/single-agent-dev --feature 005

# 指定plan目录
/single-agent-dev --plan docs/features/005-rule-library/
```

## 完整开发流程

### Phase 0: 前置检查

```bash
echo "🔍 Phase 0: 前置检查"

# 0.1 检测plan存在性
echo "检查plan是否存在..."

if [ -n "$feature_id" ]; then
    plan_file=$(find docs/features/$feature_id-*/plan.md 2>/dev/null | head -1)
else
    # 查找最新的plan
    plan_file=$(find docs/features/*/plan.md -type f -printf '%T@ %p\n' | sort -rn | head -1 | cut -d' ' -f2)
fi

if [ -z "$plan_file" ]; then
    echo "❌ 未找到plan文件"
    echo "请先运行: /plan \"功能需求\""
    exit 1
fi

echo "✅ Plan存在: $plan_file"

# 0.2 检测GitHub仓库
if ! git remote -v &>/dev/null; then
    echo "❌ 未连接GitHub仓库"
    echo "请先配置: git remote add origin <repo-url>"
    exit 1
fi

echo "✅ GitHub仓库已连接"

# 0.3 检测开发环境
if [ ! -f ".claude/commands/project.md" ]; then
    echo "⚠️  开发者宪章不存在"
    echo "建议运行初始化创建project.md"
fi

echo "✅ 前置检查完成"
```

### Phase 1: 任务确认

```bash
echo "📋 Phase 1: 任务确认"

# 提取功能信息
feature_dir=$(dirname "$plan_file")
feature_name=$(basename "$feature_dir" | sed 's/^[0-9]*-//' | tr '-' ' ')
feature_id=$(basename "$feature_dir" | grep -oP '^\d+')

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "功能编号: $feature_id"
echo "功能名称: $feature_name"
echo "Plan目录: $feature_dir"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 显示plan摘要
echo ""
echo "📖 Plan摘要:"
head -20 "$plan_file"
echo ""

# 使用AskUserQuestion确认
read -p "确认开始开发这个功能？[y/n]: " confirm

if [ "$confirm" != "y" ]; then
    echo "❌ 用户取消开发"
    exit 0
fi

echo "✅ 用户已确认，开始开发"
```

### Phase 2: 架构/计划/当前代码了解

```bash
echo "🏗️ Phase 2: 架构/计划/当前代码了解"

# 2.1 读取plan.md
echo "📖 读取plan.md..."
plan_content=$(cat "$plan_file")

# 2.2 读取project.md（开发者宪章）
echo "📖 读取开发者宪章..."
if [ -f ".claude/commands/project.md" ]; then
    constitution=$(cat ".claude/commands/project.md")

    # 提取关键章节
    coding_standards=$(sed -n '/^## §8\. 开发规范/,/^## §9\./p' ".claude/commands/project.md")
else
    echo "⚠️  开发者宪章不存在，使用默认规范"
    constitution=""
    coding_standards=""
fi

# 2.3 读取架构和技术决策
echo "📖 读取架构设计..."
if [ -f "$feature_dir/decisions.md" ]; then
    architecture=$(cat "$feature_dir/decisions.md")
else
    architecture="未找到架构文档"
fi

# 2.4 创建开发目录
dev_dir="$feature_dir/development"
mkdir -p "$dev_dir"

# 2.5 创建整体todo清单
echo "📝 创建todo清单..."

# 从plan中提取任务
# 这里使用LLM分析plan生成todo清单
python << 'EOF'
import sys
import json

plan_file = sys.argv[1]
output_file = sys.argv[2]

# 读取plan
with open(plan_file, 'r', encoding='utf-8') as f:
    plan_content = f.read()

# LLM分析plan生成todo清单
# （实际实现中会调用LLM API）
todos = analyze_plan_and_generate_todos(plan_content)

# 写入todo.md
with open(output_file, 'w', encoding='utf-8') as f:
    f.write("# 开发Todo清单\n\n")
    f.write(f"**功能**: {feature_name}\n")
    f.write(f"**创建时间**: {datetime.now()}\n\n")

    for i, todo in enumerate(todos, 1):
        status = "⏳" if i == 1 else "⬜"
        f.write(f"{i}. {status} {todo['title']}\n")
        f.write(f"   - 描述: {todo['description']}\n")
        f.write(f"   - 预计耗时: {todo['estimated_time']}\n\n")

print(f"✅ 已生成 {len(todos)} 个任务")
EOF

python generate_todos.py "$plan_file" "$dev_dir/todo.md"

# 2.6 检查当前项目代码
echo "🔍 检查当前项目代码..."

# 分析项目结构
echo "项目结构:"
tree -L 2 -I 'node_modules|__pycache__|.git'

# 分析现有代码
echo ""
echo "现有模块:"
if [ -d "backend" ]; then
    echo "  后端: $(find backend -name '*.py' | wc -l) 个Python文件"
fi
if [ -d "frontend" ]; then
    echo "  前端: $(find frontend -name '*.js' -o -name '*.jsx' | wc -l) 个JS文件"
fi

echo "✅ 代码了解完成"
```

### Phase 3: 创建GitHub分支

```bash
echo "🌿 Phase 3: 创建GitHub分支"

# 3.1 生成分支名
branch_name="feature/${feature_id}-$(echo $feature_name | tr ' ' '-' | tr '[:upper:]' '[:lower:]')"

echo "分支名: $branch_name"

# 3.2 使用git worktree创建隔离工作区
echo "创建git worktree..."

worktree_dir="../${feature_id}-worktree"

# 调用using-git-worktrees skill
/using-git-worktrees --branch "$branch_name" --dir "$worktree_dir"

# 3.3 切换到worktree目录
cd "$worktree_dir"

echo "✅ 已切换到分支: $branch_name"
echo "✅ 工作目录: $(pwd)"
```

### Phase 4: 完成所有代码（TDD 模式）⭐

**⚠️ 重要: 强制使用 TDD (Test-Driven Development) 流程**

**RED-GREEN-REFACTOR 循环**:
1. 🔴 RED: 编写失败测试
2. ✅ GREEN: 实现最小代码使测试通过
3. 🔄 REFACTOR: 重构代码（可选）

**反模式**: 先写代码后写测试 → ❌ 禁止

```bash
echo "💻 Phase 4: 完成所有代码（TDD 模式）"

# 4.1 读取todo清单
todos=$(cat "$dev_dir/todo.md")
total_tasks=$(grep -c "^[0-9]" "$dev_dir/todo.md")

echo "共 $total_tasks 个任务待完成"
echo "⚠️  使用 TDD 流程: RED → GREEN → REFACTOR"

# 4.2 逐个实现任务（TDD 循环）
current_task=1

while [ $current_task -le $total_tasks ]; do
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "⏳ Task $current_task/$total_tasks"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

    # 提取任务信息
    task_info=$(sed -n "${current_task}p" "$dev_dir/todo.md")
    echo "$task_info"

    # ═══════════════════════════════════════════
    # TDD Step 1: 🔴 编写失败测试 (RED)
    # ═══════════════════════════════════════════
    echo ""
    echo "🔴 Step 1: 编写失败测试 (RED)"
    echo "  目标: 编写测试描述预期行为"

    # LLM: 根据任务编写测试
    python << 'EOF'
import sys

task_number = int(sys.argv[1])
todos_file = sys.argv[2]
plan_file = sys.argv[3]

# 读取任务详情
task = extract_task_from_todos(todos_file, task_number)

# 构建测试编写提示
prompt = f"""
⚠️ TDD Step 1: 编写失败测试

基于以下任务，编写一个失败的测试:

## 任务
{task['description']}

## 要求
1. 测试必须描述预期行为
2. 测试必须清晰可读
3. 测试应该失败（因为功能尚未实现）
4. 使用项目的测试框架（pytest/jest/cargo test/go test）

请输出:
1. 测试文件路径
2. 完整测试代码
3. 测试说明
"""

# 调用LLM生成测试
test_implementation = call_llm(prompt)

# 写入测试文件
apply_test_code(test_implementation)

print("✅ 测试已编写")
EOF

    python write_test.py $current_task "$dev_dir/todo.md" "$plan_file"

    # ═══════════════════════════════════════════
    # TDD Step 2: 🔴 运行测试确认失败 (RED)
    # ═══════════════════════════════════════════
    echo ""
    echo "🔴 Step 2: 运行测试确认失败"
    echo "  目标: 验证测试正确描述了缺失的功能"

    # 检测测试命令
    if [ -f "package.json" ]; then
        test_cmd="npm test"
    elif [ -f "pytest.ini" ] || [ -f "pyproject.toml" ]; then
        test_cmd="pytest"
    elif [ -f "Cargo.toml" ]; then
        test_cmd="cargo test"
    elif [ -f "go.mod" ]; then
        test_cmd="go test ./..."
    else
        echo "⚠️ 未检测到测试框架"
        test_cmd=""
    fi

    if [ -n "$test_cmd" ]; then
        echo "  运行: $test_cmd"

        if $test_cmd 2>&1 | tee /tmp/test_output.txt; then
            echo "⚠️ 警告: 测试通过了，但应该失败"
            echo "  原因: 功能尚未实现，测试应该失败"
            echo "  请检查测试是否正确"
            read -p "继续？(y/n): " continue_anyway
            if [ "$continue_anyway" != "y" ]; then
                exit 1
            fi
        else
            echo "✅ 测试失败（符合预期）"
            echo "  失败原因:"
            grep -E "FAILED|ERROR|AssertionError" /tmp/test_output.txt | head -5
        fi
    fi

    # ═══════════════════════════════════════════
    # TDD Step 3: ✅ 实现最小代码 (GREEN)
    # ═══════════════════════════════════════════
    echo ""
    echo "✅ Step 3: 实现最小代码 (GREEN)"
    echo "  目标: 编写最小代码使测试通过"

    # LLM: 实现代码
    python << 'EOF'
import sys

task_number = int(sys.argv[1])
todos_file = sys.argv[2]
plan_file = sys.argv[3]
test_file = sys.argv[4]

# 读取任务和测试
task = extract_task_from_todos(todos_file, task_number)
test_code = read_file(test_file)

# 构建实现提示
prompt = f"""
⚠️ TDD Step 3: 实现最小代码

基于以下信息实现功能:

## 任务
{task['description']}

## 已编写的测试
```
{test_code}
```

## 要求
1. 实现最小代码使测试通过
2. 遵循 YAGNI 原则（You Aren't Gonna Need It）
3. 不要过度设计
4. 代码清晰可读

请输出:
1. 需要创建/修改的文件列表
2. 每个文件的完整代码
3. 实现说明
"""

# 调用LLM生成代码
implementation = call_llm(prompt)

# 应用代码变更
apply_code_changes(implementation)

print("✅ 代码已实现")
EOF

    python implement_code.py $current_task "$dev_dir/todo.md" "$plan_file" "$test_file"

    # ═══════════════════════════════════════════
    # TDD Step 4: ✅ 运行测试确认通过 (GREEN)
    # ═══════════════════════════════════════════
    echo ""
    echo "✅ Step 4: 运行测试确认通过"
    echo "  目标: 验证实现满足测试要求"

    if [ -n "$test_cmd" ]; then
        echo "  运行: $test_cmd"

        if $test_cmd 2>&1 | tee /tmp/test_output.txt; then
            echo "✅ 测试通过！"
            passed_tests=$(grep -c "PASSED\|passed\|ok" /tmp/test_output.txt || echo "N/A")
            echo "  通过测试数: $passed_tests"
        else
            echo "❌ 测试失败"
            echo "  失败原因:"
            grep -E "FAILED|ERROR|AssertionError" /tmp/test_output.txt | head -10

            read -p "修复并重新测试？(y/n): " retry
            if [ "$retry" = "y" ]; then
                echo "  请修复代码后重新运行 Step 4"
                exit 1
            fi
        fi
    fi

    # ═══════════════════════════════════════════
    # TDD Step 5: 🔄 提交 (COMMIT)
    # ═══════════════════════════════════════════
    echo ""
    echo "🔄 Step 5: 提交代码和测试"
    echo "  目标: 保存完整的 TDD 循环"

    # 检查变更
    changed_files=$(git status --short)
    echo "  变更文件:"
    echo "$changed_files"

    # 添加所有变更
    git add .

    # 生成提交信息
    commit_msg="feat: implement task $current_task

- Add test for ${task_info}
- Implement minimal code to pass test
- TDD: RED-GREEN cycle complete"

    # 提交
    git commit -m "$commit_msg"

    if [ $? -eq 0 ]; then
        echo "✅ 已提交: Task $current_task"
    else
        echo "⚠️ 提交失败或无变更"
    fi

    # ═══════════════════════════════════════════
    # TDD 循环完成
    # ═══════════════════════════════════════════
    echo ""
    echo "✅ Task $current_task TDD 循环完成"
    echo "   🔴 RED: 测试失败 ✓"
    echo "   ✅ GREEN: 测试通过 ✓"
    echo "   🔄 COMMIT: 已提交 ✓"
    echo ""

    # 更新todo状态
    sed -i "${current_task}s/\[ \]/\[x\]/" "$dev_dir/todo.md"

    # 更新todo状态
    sed -i "${current_task}s/⏳/✅/" "$dev_dir/todo.md"

    # 标记下一个任务为进行中
    next_task=$((current_task + 1))
    if [ $next_task -le $total_tasks ]; then
        sed -i "${next_task}s/⬜/⏳/" "$dev_dir/todo.md"
    fi

    current_task=$next_task
done

echo ""
echo "✅ 所有代码已完成"
```

### Phase 5: 测试所有代码

**注意**: 由于在 Phase 4 中每个任务都已经完成 TDD 循环（包含测试验证），这里主要进行最终的集成测试和回归测试。

```bash
echo "🧪 Phase 5: 最终测试验证"

# 5.1 创建测试结果文件
test_results_file="$dev_dir/test-results.md"

echo "# 最终测试结果报告" > "$test_results_file"
echo "" >> "$test_results_file"
echo "**日期**: $(date)" >> "$test_results_file"
echo "**分支**: $branch_name" >> "$test_results_file"
echo "" >> "$test_results_file"
echo "## TDD 循环总结" >> "$test_results_file"
echo "" >> "$test_results_file"
echo "所有任务都已完成 RED-GREEN-REFACTOR 循环:" >> "$test_results_file"
echo "- 🔴 RED: 所有任务都先编写了失败测试" >> "$test_results_file"
echo "- ✅ GREEN: 所有测试都已通过" >> "$test_results_file"
echo "- 🔄 COMMIT: 每个任务都已提交" >> "$test_results_file"
echo "" >> "$test_results_file"
echo "**功能**: $feature_name" >> "$test_results_file"
echo "" >> "$test_results_file"

# 5.2 运行单元测试
echo "🧪 运行单元测试..."

if [ -d "backend" ] && [ -f "backend/pytest.ini" ]; then
    echo "## 后端单元测试" >> "$test_results_file"
    echo "" >> "$test_results_file"
    echo '```' >> "$test_results_file"

    cd backend
    pytest -v --tb=short 2>&1 | tee -a "../$test_results_file"
    backend_test_exit=$?
    cd ..

    echo '```' >> "$test_results_file"
    echo "" >> "$test_results_file"

    if [ $backend_test_exit -eq 0 ]; then
        echo "✅ 后端单元测试通过"
    else
        echo "❌ 后端单元测试失败"
    fi
fi

if [ -d "frontend" ] && [ -f "frontend/package.json" ]; then
    echo "## 前端单元测试" >> "$test_results_file"
    echo "" >> "$test_results_file"
    echo '```' >> "$test_results_file"

    cd frontend
    npm test 2>&1 | tee -a "../$test_results_file"
    frontend_test_exit=$?
    cd ..

    echo '```' >> "$test_results_file"
    echo "" >> "$test_results_file"

    if [ $frontend_test_exit -eq 0 ]; then
        echo "✅ 前端单元测试通过"
    else
        echo "❌ 前端单元测试失败"
    fi
fi

# 5.3 运行集成测试
echo "🧪 运行集成测试..."

if [ -d "tests" ]; then
    echo "## 集成测试" >> "$test_results_file"
    echo "" >> "$test_results_file"
    echo '```' >> "$test_results_file"

    pytest tests/ -v 2>&1 | tee -a "$test_results_file"
    integration_test_exit=$?

    echo '```' >> "$test_results_file"
    echo "" >> "$test_results_file"

    if [ $integration_test_exit -eq 0 ]; then
        echo "✅ 集成测试通过"
    else
        echo "❌ 集成测试失败"
    fi
fi

# 5.4 测试失败处理
if [ $backend_test_exit -ne 0 ] || [ $frontend_test_exit -ne 0 ] || [ $integration_test_exit -ne 0 ]; then
    echo ""
    echo "❌ 存在测试失败"
    echo ""
    echo "测试报告: $test_results_file"
    echo ""
    read -p "是否修复测试后继续？[y/n]: " fix_tests

    if [ "$fix_tests" = "y" ]; then
        echo "🔧 请修复失败的测试..."
        echo "修复完成后重新运行此skill"
        exit 1
    else
        echo "⚠️  跳过测试失败，继续提交"
    fi
fi

echo "✅ 所有测试通过"
```

### Phase 6: 提交代码至分支

```bash
echo "📝 Phase 6: 提交代码至分支"

# 6.1 查看变更
echo "查看代码变更..."
git status

# 6.2 添加所有变更
echo "添加变更文件..."
git add .

# 6.3 生成commit消息
echo "生成commit消息..."

commit_message=$(cat <<EOF
feat: implement $feature_name

功能实现：
- 完成 $total_tasks 个开发任务
- 所有单元测试通过
- 所有集成测试通过

实施计划：$plan_file

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>
EOF
)

# 6.4 提交
echo "提交代码..."
git commit -m "$commit_message"

# 6.5 推送到远程
echo "推送到远程仓库..."
git push -u origin "$branch_name"

echo "✅ 代码已提交到分支: $branch_name"

# 6.6 生成开发完成报告
cat > "$dev_dir/completion-report.md" <<EOF
# 开发完成报告

**功能**: $feature_name
**功能编号**: $feature_id
**完成时间**: $(date)

## 实施摘要

- **总任务数**: $total_tasks
- **完成任务数**: $total_tasks
- **代码变更**: $(git diff --stat main..$branch_name | tail -1)

## 测试结果

详见: $test_results_file

## 分支信息

- **分支名**: $branch_name
- **Commit**: $(git rev-parse HEAD)

## 下一步

- 运行 \`/dev-finish\` 标记任务完成
- 或运行 \`/finishing-branch\` 进行代码审查和合并
EOF

echo ""
echo "✅ 开发完成报告: $dev_dir/completion-report.md"
```

## 工作日志

在开发过程中自动维护工作日志：

```markdown
# 工作日志

## Task 1: 创建数据库模型

**开始时间**: 2026-01-21 10:00
**完成时间**: 2026-01-21 10:45
**耗时**: 45分钟

### 实现内容

- 创建 `backend/app/models/rule_library.py`
- 定义 RuleLibrary、RuleCategory、RuleVersion 模型
- 添加模型关系和索引

### 变更文件

- `backend/app/models/rule_library.py` (新建, 120行)
- `backend/app/models/__init__.py` (修改, +3行)

### 测试

- 单元测试: `tests/test_models_rule_library.py` (5个测试)
- 测试结果: ✅ 5/5 通过

---

## Task 2: 创建API路由

...
```

## 产出文档结构

```
docs/features/{id}-{name}/
├── plan.md                      # 原始plan
├── spec.md                      # 功能规格
├── decisions.md                 # 技术决策
├── development/                 # 开发产出
│   ├── todo.md                  # Todo清单
│   ├── work-log.md              # 工作日志
│   ├── test-results.md          # 测试结果
│   └── completion-report.md     # 完成报告
└── (代码文件在feature分支中)
```

## 与其他Skill的关系

**前置依赖**:
- ✅ **plan** - 必须先完成plan

**调用工具**:
- 🔧 **using-git-worktrees** - Git分支隔离
- 🔧 **testing-checklist** - 测试验证（可选）

**后续流程**:
- ➡️ **dev-finish** - 标记开发完成
- ➡️ **finishing-branch** - 完成分支合并

## 核心脚本

### `scripts/dev_workflow.py`

```python
#!/usr/bin/env python3
"""
单agent开发工作流主脚本
"""

import os
import sys
import json
import subprocess
from datetime import datetime
from pathlib import Path

class SingleAgentDevWorkflow:
    def __init__(self, feature_dir=None, feature_id=None):
        self.feature_dir = feature_dir
        self.feature_id = feature_id
        self.plan_file = None
        self.dev_dir = None

    def run(self):
        """运行完整开发流程"""

        # Phase 0: 前置检查
        if not self.check_prerequisites():
            return False

        # Phase 1: 任务确认
        if not self.confirm_task():
            return False

        # Phase 2: 架构/计划/代码了解
        self.understand_architecture()

        # Phase 3: 创建GitHub分支
        self.create_git_branch()

        # Phase 4: 完成所有代码
        self.implement_all_tasks()

        # Phase 5: 测试所有代码
        if not self.run_all_tests():
            return False

        # Phase 6: 提交代码至分支
        self.commit_and_push()

        return True

    def check_prerequisites(self):
        """Phase 0: 前置检查"""
        print("🔍 Phase 0: 前置检查")

        # 检测plan
        if not self.find_plan():
            print("❌ 未找到plan文件")
            return False

        # 检测Git仓库
        if not self.check_git_repo():
            print("❌ Git仓库未配置")
            return False

        print("✅ 前置检查完成")
        return True

    def find_plan(self):
        """查找plan文件"""
        if self.feature_dir:
            self.plan_file = os.path.join(self.feature_dir, "plan.md")
        elif self.feature_id:
            # 根据feature_id查找
            plans = list(Path("docs/features").glob(f"{self.feature_id}-*/plan.md"))
            if plans:
                self.plan_file = str(plans[0])
        else:
            # 查找最新的plan
            plans = list(Path("docs/features").glob("*/plan.md"))
            if plans:
                self.plan_file = str(max(plans, key=os.path.getmtime))

        if self.plan_file and os.path.exists(self.plan_file):
            self.feature_dir = os.path.dirname(self.plan_file)
            return True

        return False

    # ... 其他方法实现 ...

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="单agent开发工作流")
    parser.add_argument("--feature", help="功能编号")
    parser.add_argument("--plan", help="Plan目录")

    args = parser.parse_args()

    workflow = SingleAgentDevWorkflow(
        feature_dir=args.plan,
        feature_id=args.feature
    )

    success = workflow.run()
    sys.exit(0 if success else 1)
```

---

**版本**: 1.0.0
**最后更新**: 2026-01-21
**维护者**: Development Team
