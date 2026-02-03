# skill-finder

**智能Skills搜索与推荐工具**

基于完整的项目Plan，自动搜索、匹配、测试相关Skills，生成详细的推荐报告。

---

## 📋 功能概述

skill-finder是plan工具包中的核心工具，在完成架构设计后自动执行，帮助识别可以加速开发的Skills：

1. **智能搜索**: 基于Plan文档搜索本地Skills库
2. **多维度匹配**: 综合评估关键词、技术栈、用途、标签匹配度
3. **自动化测试**: 验证Skills的完整性和可用性
4. **推荐报告**: 生成详细的Markdown报告，按匹配度分级推荐

---

## 🎯 在Plan中的位置

```
Phase 5: 架构设计
      ↓
⭐ Phase 5.5: Skills搜索与推荐（skill-finder介入）
      ↓
Phase 6: 实施计划
```

**为什么在这个位置？**

- ✅ Phase 5完成后，架构和技术栈已确定
- ✅ 在Phase 6生成实施计划前，识别可用Skills
- ✅ 推荐的Skills可以集成到实施计划中

---

## 🚀 使用方式

### 1. 作为Plan工具包使用（推荐）

skill-finder会在plan流程中自动执行：

```bash
# 运行plan
/plan "实现规则库管理功能"

# plan流程会自动调用skill-finder
# Phase 5: 架构设计 ✅
# Phase 5.5: Skills搜索与推荐 ← 自动执行
#   🔧 调用skill-finder搜索...
#   🧪 测试Skills可用性...
#   📊 生成推荐报告...
#   ✅ 找到12个Skills
```

### 2. 独立使用

也可以独立运行skill-finder：

```bash
# 1. 搜索Skills
python scripts/find_skills.py <plan_path> [output_json]

# 2. 测试Skills
python scripts/test_skill.py <skills_json> [test_results_json]

# 3. 生成报告
python scripts/generate_report.py <skills_json> <test_results_json> <plan_path> [output_md]
```

**示例**：

```bash
cd .claude/skills/skill-finder

# 完整流程
python scripts/find_skills.py docs/features/005-rule-library/plan.md skills.json
python scripts/test_skill.py skills.json test_results.json
python scripts/generate_report.py skills.json test_results.json docs/features/005-rule-library/plan.md report.md
```

---

## 📊 匹配算法

skill-finder使用多维度加权评分算法：

```python
总分 = (
    关键词匹配 × 40% +
    技术栈匹配 × 30% +
    用途匹配 × 20% +
    标签匹配 × 10%
)
```

### 1. 关键词匹配（40%）

从Plan文档中提取高频关键词，与Skill的标签和描述匹配。

**示例**：

- Plan关键词: `["前端", "美观", "UI", "React", "设计"]`
- Skill标签: `["UI设计", "样式规范", "前端风格"]`
- 匹配度: 3/5 = 60%

### 2. 技术栈匹配（30%）

识别Plan中使用的技术栈，与Skill描述中的技术匹配。

**示例**：

- Plan技术栈: `["React", "FastAPI", "PostgreSQL"]`
- Skill描述包含: `"React", "FastAPI"`
- 匹配度: 2/3 = 67%

### 3. 用途匹配（20%）

检测Plan的特殊需求（如并行开发、DevOps、UI测试），与Skill功能匹配。

**示例**：

- Plan特殊需求: `["parallel_development", "devops"]`
- Skill匹配: `"parallel"`（在名称或描述中）
- 匹配度: 50%

### 4. 标签匹配（10%）

Plan的核心需求与Skill标签直接匹配。

**示例**：

- Plan需求: `["测试", "部署", "监控"]`
- Skill标签: `["测试", "自动化"]`
- 匹配度: 1/3 = 33%

---

## 🧪 测试验证

skill-finder会自动测试每个找到的Skill，包括5项检查：

### 必需测试（失败则标记为不可用）

1. **SKILL.md存在性**: 检查SKILL.md文件是否存在
2. **YAML front matter**: 验证SKILL.md包含有效的YAML元数据
3. **必需字段**: 确保包含 name、description、category

### 推荐测试（缺失仅警告）

4. **README.md**: 检查是否有使用说明
5. **EXAMPLES.md**: 检查是否有示例文档

### 警告检测

- 缺少推荐字段（tags、version）
- scripts目录存在但需要手动检查依赖

---

## 📝 推荐报告

生成的报告包含以下内容：

### 1. 推荐摘要

```markdown
- 找到Skills: 12个
- 强烈推荐: 5个 ⭐⭐⭐（匹配度 >= 80%）
- 推荐: 4个 ⭐⭐（匹配度 60-80%）
- 可选: 3个 ⭐（匹配度 50-60%）
```

### 2. 项目分析

- 技术栈
- 核心需求
- 特殊需求

### 3. Skills详细信息

每个Skill包含：

- **匹配度**: 百分比评分
- **路径**: Skill所在目录
- **分类**: 功能分类
- **描述**: 功能说明
- **测试结果**: 自动测试通过情况
- **推荐理由**: 为什么推荐（仅强烈推荐显示）

### 4. 部署建议

提供一键部署命令：

```bash
cp -r E:/skills/skills_packages/styling/frontend-style .claude/skills/frontend-style
cp -r E:/skills/skills_packages/deployment/devops .claude/skills/devops
```

### 5. 注意事项

- 测试警告
- 依赖检查提示

---

## ⚙️ 配置

skill-finder的配置在 `scripts/find_skills.py` 中：

```python
config = {
    "search": {
        "local_dirs": [
            "E:/skills/skills_packages/",  # 全局Skills库
            ".claude/skills/"              # 项目Skills
        ],
        "min_match_score": 0.5  # 最低匹配分数（50%）
    },
    "testing": {
        "enabled": True,
        "timeout": 30  # 测试超时（秒）
    },
    "output": {
        "format": "markdown",
        "sort_by": "score"  # 按分数排序
    }
}
```

### 自定义搜索目录

修改 `local_dirs` 添加自定义Skills库：

```python
"local_dirs": [
    "E:/skills/skills_packages/",
    ".claude/skills/",
    "D:/my-custom-skills/",  # 自定义Skills库
]
```

### 调整匹配阈值

降低阈值可以找到更多Skills，提高阈值只显示高匹配度的Skills：

```python
"min_match_score": 0.4  # 40%以上都显示
```

---

## 📂 输出文件

skill-finder生成以下文件：

```
docs/features/XXX-feature-name/
├── plan-draft.md                # 临时Plan草稿（供分析用）
├── skills_recommendation.json   # 搜索结果（JSON格式）
├── test_results.json           # 测试结果（JSON格式）
└── skills_recommendation.md    # 推荐报告（Markdown）
```

### skills_recommendation.json

```json
{
  "plan_info": {
    "project_type": "Web",
    "tech_stack": ["React", "FastAPI", "PostgreSQL"],
    "requirements": ["UI美观", "性能优化", "测试"],
    "keywords": ["前端", "后端", "数据库", "API"],
    "special_needs": ["parallel_development", "devops"]
  },
  "found_skills": [
    {
      "name": "frontend-style",
      "path": "E:/skills/skills_packages/styling/frontend-style",
      "score": 0.92,
      "source": "local",
      "metadata": {
        "category": "Styling",
        "description": "前端UI风格设计规范skill",
        "tags": ["UI设计", "样式规范", "前端风格"]
      }
    }
  ],
  "summary": {
    "total": 12,
    "highly_recommended": 5,
    "recommended": 4,
    "optional": 3
  }
}
```

### test_results.json

```json
{
  "test_results": [
    {
      "skill_path": "E:/skills/skills_packages/styling/frontend-style",
      "skill_name": "frontend-style",
      "tests": [
        {
          "name": "SKILL.md存在",
          "status": "PASS",
          "details": "文件路径: ..."
        }
      ],
      "passed": 5,
      "failed": 0,
      "warnings": []
    }
  ],
  "summary": {
    "total_skills": 12,
    "fully_passed": 10,
    "partially_passed": 2,
    "failed": 0
  }
}
```

---

## 🔧 开发与扩展

### 添加新的匹配维度

编辑 `scripts/find_skills.py` 的 `_calculate_match_score` 方法：

```python
def _calculate_match_score(self, skill_meta: Dict) -> float:
    scores = {
        "keyword_match": 0.0,
        "tech_stack_match": 0.0,
        "purpose_match": 0.0,
        "tag_match": 0.0,
        "custom_match": 0.0,  # 新增维度
    }

    # 计算自定义匹配
    scores["custom_match"] = custom_matching_logic(skill_meta)

    # 调整权重
    total_score = (
        scores["keyword_match"] * 0.35 +
        scores["tech_stack_match"] * 0.25 +
        scores["purpose_match"] * 0.20 +
        scores["tag_match"] * 0.10 +
        scores["custom_match"] * 0.10  # 新维度占10%
    )

    return min(total_score, 1.0)
```

### 添加新的测试项

编辑 `scripts/test_skill.py` 的 `validate_skill` 方法：

```python
def validate_skill(self, skill_path: str) -> Dict:
    result = {...}

    # 现有测试
    result = self._test_skill_md_exists(skill_path, result)
    result = self._test_skill_md_format(skill_path, result)
    result = self._test_readme_exists(skill_path, result)
    result = self._test_examples_exists(skill_path, result)
    result = self._test_scripts_dir(skill_path, result)

    # 添加新测试
    result = self._test_custom_requirement(skill_path, result)

    return result
```

---

## 📖 示例

### 示例1: 查看示例Plan

```bash
cat examples/example_plan.md
```

这是一个完整的Web应用Plan示例，包含：

- 前端: React + Ant Design
- 后端: FastAPI + Python
- 数据库: PostgreSQL
- 部署: Docker + Kubernetes

### 示例2: 查看示例输出

```bash
cat examples/example_output.md
```

这是基于示例Plan生成的推荐报告，包含12个推荐Skills。

### 示例3: 运行完整流程

```bash
cd .claude/skills/skill-finder

# 使用示例Plan运行
python scripts/find_skills.py examples/example_plan.md skills.json
python scripts/test_skill.py skills.json test_results.json
python scripts/generate_report.py skills.json test_results.json examples/example_plan.md report.md

# 查看报告
cat report.md
```

---

## ⚠️ 注意事项

### 1. Skills库路径

确保配置的 `local_dirs` 路径存在且包含有效的Skills：

```python
"local_dirs": [
    "E:/skills/skills_packages/",  # 确保此路径存在
    ".claude/skills/"
]
```

### 2. Python依赖

skill-finder需要以下Python包：

```bash
pip install pyyaml
```

### 3. 匹配度调优

如果找到的Skills太少，降低 `min_match_score`：

```python
"min_match_score": 0.4  # 从0.5降低到0.4
```

如果找到太多不相关Skills，提高阈值：

```python
"min_match_score": 0.6  # 从0.5提高到0.6
```

---

## 🤝 与其他工具的关系

### Plan工具包中的位置

```
plan/tools/
├── web-research/       # Phase 2: 网络调研
├── github-search/      # Phase 2: GitHub搜索
├── clone-reference/    # Phase 2: 克隆参考项目
├── minimal-demo/       # Phase 3: 最小化验证
├── tech-comparison/    # Phase 2: 技术方案对比
└── skill-finder/       # Phase 5.5: Skills搜索 ⭐
```

### 工作流程

```
Phase 2: 技术调研
  ↓
使用 web-research 搜索方案
使用 github-search 找开源项目
使用 tech-comparison 对比方案
  ↓
Phase 3: 最小化验证
  ↓
使用 minimal-demo 创建验证demo
  ↓
Phase 5: 架构设计
  ↓
Phase 5.5: Skills搜索 ⭐
  ↓
使用 skill-finder 找相关Skills
自动测试验证
生成推荐报告
部署推荐Skills
  ↓
Phase 6: 实施计划（集成推荐的Skills）
```

---

## 📚 参考资料

- **完整示例**: `examples/` 目录
- **Plan集成**: `E:/skills/skills_packages/planning/plan/SKILL.md`（Phase 5.5部分）
- **Skill格式**: Skills必须包含SKILL.md和YAML front matter

---

## 🎯 最佳实践

### 1. Plan编写建议

为了让skill-finder找到最相关的Skills，Plan文档应该：

- ✅ 明确列出使用的技术栈
- ✅ 详细描述功能需求（关键词丰富）
- ✅ 标注特殊场景（如并行开发、DevOps等）
- ✅ 包含架构设计说明

### 2. Skills编写建议

为了让Skills被准确匹配，SKILL.md应该：

- ✅ 完整的YAML front matter（包含name、description、category、tags）
- ✅ 描述中包含技术栈关键词（如"React"、"FastAPI"）
- ✅ 标签准确反映功能（如"UI设计"、"测试"）
- ✅ 提供README.md和EXAMPLES.md

### 3. 审查推荐结果

自动推荐不一定100%准确，应该：

- ✅ 查看推荐报告，理解推荐理由
- ✅ 检查匹配度，优先使用⭐⭐⭐强烈推荐的Skills
- ✅ 查看测试结果，避免使用测试失败的Skills
- ✅ 根据实际需求决定是否部署

---

**版本**: v1.0.0
**最后更新**: 2026-01-21
**维护者**: Planning Tools Team
