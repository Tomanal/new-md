---
name: plan-tools
description: Plan工具包管理 - 添加、移除、列出plan工具包中的工具
category: Plan Management
tags: [tools, management, plan]
---

# Plan Tools - Plan工具包管理

## 概述

管理plan工具包中的工具，允许用户添加自定义工具来扩展plan的能力。

## 使用方式

### 列出工具

```bash
# 列出所有可用工具
/plan-tools list

# 显示工具详情
/plan-tools info web-research
```

### 添加工具

```bash
# 从文件添加工具
/plan-tools add path/to/custom-tool.md

# 从URL添加工具
/plan-tools add https://example.com/tools/api-tester.md
```

### 移除工具

```bash
/plan-tools remove custom-tool
```

## 工具规范

自定义工具必须遵循以下格式：

```markdown
---
name: tool-name
description: 工具简短描述
category: Plan Tools
tags: [tag1, tag2]
---

# Tool Name - 工具全称

## 用途

[描述工具的用途]

## 使用方式

```bash
tool-name [参数]
```

## 工作流程

1. [步骤1]
2. [步骤2]
...

## 实现

[提供实现逻辑或代码示例]

## 输出示例

[展示工具的输出格式]

---

**用于**: Plan [明确模式/探索模式/both]
**输出**: [描述输出到哪里]
```

## 内置工具列表

当前Plan工具包包含以下工具：

1. **web-research** - 网络调研
   - 搜索技术方案和最佳实践
   - 输出: feature/research.md

2. **github-search** - GitHub项目搜索
   - 搜索和分析开源项目
   - 输出: feature/research.md

3. **clone-reference** - 克隆参考项目
   - 克隆项目到feature/reference/
   - 输出: feature/reference/ + ANALYSIS.md

4. **minimal-demo** - 创建最小化验证
   - 快速创建可行性验证demo
   - 输出: feature/test/minimal-demo/

5. **tech-comparison** - 技术方案对比
   - 系统化对比多个技术方案
   - 输出: feature/research.md + decisions.md

## 示例：添加自定义工具

### 示例1: API测试工具

```markdown
---
name: api-tester
description: API可行性测试工具 - 快速测试第三方API
category: Plan Tools
tags: [api, testing, integration]
---

# API Tester - API测试工具

## 用途

测试第三方API的可用性和性能：
- 测试API连接性
- 测试响应时间
- 测试数据格式
- 记录测试结果

## 使用方式

```bash
api-tester --url "https://api.example.com/endpoint" --method POST
```

## 工作流程

1. 发送API请求
2. 记录响应时间
3. 验证响应格式
4. 生成测试报告

## 实现

```python
import requests
import time

def test_api(url, method="GET", data=None):
    start_time = time.time()

    try:
        response = requests.request(method, url, json=data)
        elapsed_time = (time.time() - start_time) * 1000

        result = {
            "status": "success",
            "status_code": response.status_code,
            "response_time": f"{elapsed_time:.2f}ms",
            "data": response.json()
        }

    except Exception as e:
        result = {
            "status": "error",
            "error": str(e)
        }

    return result
```

## 输出示例

```markdown
### API测试结果

**测试时间**: 2024-01-20 14:30:00
**API URL**: https://api.example.com/recommend

**结果**:
- ✅ 连接成功
- 状态码: 200
- 响应时间: 145ms
- 数据格式: Valid JSON

**响应示例**:
```json
{
  "recommendations": [...]
}
```

**结论**: API可用，性能满足要求
```

---

**用于**: Plan探索模式
**输出**: feature/research.md
```

### 添加此工具

```bash
# 保存上面的内容到文件
echo "[上面的内容]" > custom-tools/api-tester.md

# 添加到plan工具包
/plan-tools add custom-tools/api-tester.md

# 输出:
✅ 工具已添加: api-tester
📖 查看帮助: /plan-tools info api-tester
```

## 实现逻辑

```python
def list_tools():
    """列出所有工具"""

    tools_dir = ".claude/skills/plan/tools"
    tools = []

    for tool_file in glob(f"{tools_dir}/*.md"):
        # 读取工具元数据
        metadata = parse_frontmatter(tool_file)

        tools.append({
            "name": metadata["name"],
            "description": metadata["description"],
            "category": metadata.get("category", "Plan Tools")
        })

    # 格式化输出
    print("Plan工具包:")
    print("=" * 50)

    for tool in tools:
        print(f"- {tool['name']}: {tool['description']}")

    print("=" * 50)
    print(f"总计: {len(tools)}个工具")

def add_tool(source_path):
    """添加工具"""

    # 验证工具格式
    if not validate_tool_format(source_path):
        raise ValueError("工具格式不符合规范")

    # 提取工具名称
    metadata = parse_frontmatter(source_path)
    tool_name = metadata["name"]

    # 复制到tools目录
    target_path = f".claude/skills/plan/tools/{tool_name}.md"

    if os.path.exists(target_path):
        confirm = input(f"工具 {tool_name} 已存在，是否覆盖? (y/n): ")
        if confirm.lower() != 'y':
            return

    shutil.copy(source_path, target_path)

    print(f"✅ 工具已添加: {tool_name}")
    print(f"📖 查看帮助: /plan-tools info {tool_name}")

def remove_tool(tool_name):
    """移除工具"""

    # 检查是否为内置工具
    builtin_tools = ["web-research", "github-search", "clone-reference",
                     "minimal-demo", "tech-comparison"]

    if tool_name in builtin_tools:
        print(f"❌ 无法移除内置工具: {tool_name}")
        return

    tool_path = f".claude/skills/plan/tools/{tool_name}.md"

    if not os.path.exists(tool_path):
        print(f"❌ 工具不存在: {tool_name}")
        return

    confirm = input(f"确认移除工具 {tool_name}? (y/n): ")
    if confirm.lower() == 'y':
        os.remove(tool_path)
        print(f"✅ 工具已移除: {tool_name}")

def info_tool(tool_name):
    """显示工具详情"""

    tool_path = f".claude/skills/plan/tools/{tool_name}.md"

    if not os.path.exists(tool_path):
        print(f"❌ 工具不存在: {tool_name}")
        return

    # 读取并显示工具文档
    content = read_file(tool_path)
    print(content)
```

## 工具验证

添加工具时会验证以下内容：

1. **格式验证**:
   - 必须有YAML frontmatter
   - 必须包含name和description

2. **内容验证**:
   - 必须有"用途"部分
   - 必须有"使用方式"部分
   - 建议有"实现"和"输出示例"

3. **命名规范**:
   - 工具名使用kebab-case
   - 不与现有工具冲突

## 最佳实践

1. **工具职责单一**: 每个工具只做一件事
2. **文档清晰**: 提供清楚的使用说明和示例
3. **可复用**: 工具应该设计为可在不同项目中使用
4. **输出标准化**: 输出格式应与内置工具一致

---

**版本**: 1.0
**最后更新**: 2026-01-20
**维护者**: Plan System Team
