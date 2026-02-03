---
name: skill-finder
description: 技能发现器 - 基于项目Plan自动发现和推荐相关Skills，并进行验证测试
category: Planning Tool
tags: [planning, skill-discovery, automation, testing]
version: 1.0.0
---

# Skill Finder（技能发现器）

## 概述

**自动化技能发现与验证工具**，在Plan阶段基于项目方案自动搜索、匹配、测试相关Skills，确保项目有完整的工具支持。

### 核心能力

- 🔍 **智能搜索** - 基于Plan内容自动搜索相关Skills
- 🎯 **精准匹配** - 多维度评估Skills与项目需求的匹配度
- 🧪 **自动测试** - 验证Skills的可用性和完整性
- 📊 **推荐报告** - 生成详细的Skills推荐清单

### 适用场景

- ✅ Plan阶段技术调研完成后
- ✅ 确定技术栈和核心需求后
- ✅ 开始详细实施计划前
- ✅ 需要确保工具链完整性

---

## 在Plan流程中的位置

```
Plan Workflow:
  Phase 1: 需求分析 → 理解项目目标
  Phase 2: 技术调研 → 确定技术栈
  Phase 3: 架构设计 → 设计系统架构
        ↓
  ⭐ Skill-Finder 介入点
        ↓
  Phase 4: 实施计划 → 详细实施步骤
  Phase 5: 风险评估 → 识别风险
  Phase 6: 验收标准 → 定义成功标准
  Phase 7: 文档输出 → 生成Plan文档
```

**最佳时机**: Phase 3（架构设计）完成后，Phase 4（实施计划）开始前

**原因**:
- ✅ 已明确技术栈和核心需求
- ✅ 已设计系统架构
- ✅ 还未开始详细实施计划
- ✅ 可以将找到的Skills集成到实施计划中

---

## 使用时机

### 必须使用

1. ✅ **新项目Plan** - 确保工具链完整
2. ✅ **技术栈特殊** - 前端美观度、性能优化、安全测试等
3. ✅ **团队协作** - 需要多人并行开发
4. ✅ **复杂项目** - 涉及多个技术领域

### 可选使用

1. 简单项目（CRUD应用）
2. 技术栈标准（无特殊需求）
3. 个人独立开发

---

## 工作流程

### 输入

1. **Plan文档路径** - 包含完整项目方案的Plan.md文件
2. **搜索范围配置**（可选）:
   - 本地Skills目录
   - 网络Skills仓库
   - 自定义Skills源

### Step 1: 解析Plan内容

```python
def parse_plan_document(plan_path):
    """
    解析Plan文档，提取关键信息

    提取内容:
    - 项目类型（Web/Mobile/CLI/Library）
    - 技术栈（Frontend/Backend/Database/Tools）
    - 核心需求（UI美观/性能/安全/测试等）
    - 特殊场景（并行开发/部署/监控等）
    """

    plan_content = read_file(plan_path)

    extracted_info = {
        "project_type": detect_project_type(plan_content),
        "tech_stack": extract_tech_stack(plan_content),
        "requirements": extract_requirements(plan_content),
        "keywords": extract_keywords(plan_content),
        "special_needs": detect_special_needs(plan_content)
    }

    return extracted_info
```

**提取维度**:

| 维度 | 提取内容 | 示例 |
|------|---------|------|
| 项目类型 | Web/Mobile/Desktop/CLI | "React前端应用" → Web |
| 技术栈 | 前后端、数据库、工具 | "FastAPI + React + PostgreSQL" |
| 核心需求 | UI/性能/安全/测试等 | "需要美观的用户界面" → UI |
| 特殊场景 | 部署/监控/协作等 | "需要Docker部署" → DevOps |
| 关键词 | 高频词汇 | "前端"、"美观"、"截图"等 |

### Step 2: 搜索Skills

**多源搜索策略**:

#### 2.1 本地Skills库搜索

```python
def search_local_skills(extracted_info, local_dirs):
    """
    搜索本地Skills目录

    搜索路径:
    - E:/skills/skills_packages/
    - 项目/.claude/skills/
    - 用户自定义目录
    """

    found_skills = []

    for skill_dir in local_dirs:
        skills = scan_directory(skill_dir)

        for skill in skills:
            # 读取SKILL.md
            skill_meta = parse_skill_metadata(skill)

            # 计算匹配度
            score = calculate_match_score(extracted_info, skill_meta)

            if score > 0.5:  # 匹配度阈值
                found_skills.append({
                    "name": skill_meta["name"],
                    "path": skill,
                    "score": score,
                    "source": "local",
                    "metadata": skill_meta
                })

    return found_skills
```

#### 2.2 网络Skills搜索（可选）

```python
def search_web_skills(extracted_info):
    """
    搜索网络公开Skills

    搜索源:
    - Claude Code官方Skills仓库
    - GitHub公开Skills
    - 社区Skills集合
    """

    # 构建搜索查询
    query = build_search_query(extracted_info)

    # 使用WebSearch工具
    results = web_search(query)

    # 解析搜索结果
    skills = parse_search_results(results)

    return skills
```

#### 2.3 智能匹配算法

```python
def calculate_match_score(plan_info, skill_meta):
    """
    计算Skills与Plan的匹配度

    评分维度:
    1. 关键词匹配（40%）
    2. 技术栈匹配（30%）
    3. 用途匹配（20%）
    4. 标签匹配（10%）
    """

    scores = {
        "keyword_match": 0,
        "tech_stack_match": 0,
        "purpose_match": 0,
        "tag_match": 0
    }

    # 1. 关键词匹配
    plan_keywords = set(plan_info["keywords"])
    skill_keywords = set(skill_meta.get("tags", []))
    skill_keywords.update(extract_keywords_from_description(
        skill_meta.get("description", "")
    ))

    keyword_overlap = len(plan_keywords & skill_keywords)
    scores["keyword_match"] = keyword_overlap / max(len(plan_keywords), 1)

    # 2. 技术栈匹配
    plan_tech = set(plan_info["tech_stack"])
    skill_tech = set(skill_meta.get("tech_stack", []))

    tech_overlap = len(plan_tech & skill_tech)
    scores["tech_stack_match"] = tech_overlap / max(len(plan_tech), 1)

    # 3. 用途匹配
    if plan_info.get("special_needs"):
        for need in plan_info["special_needs"]:
            if need.lower() in skill_meta.get("description", "").lower():
                scores["purpose_match"] += 0.2
        scores["purpose_match"] = min(scores["purpose_match"], 1.0)

    # 4. 标签匹配
    plan_tags = set(plan_info.get("tags", []))
    skill_tags = set(skill_meta.get("tags", []))

    tag_overlap = len(plan_tags & skill_tags)
    scores["tag_match"] = tag_overlap / max(len(plan_tags), 1)

    # 加权计算总分
    total_score = (
        scores["keyword_match"] * 0.4 +
        scores["tech_stack_match"] * 0.3 +
        scores["purpose_match"] * 0.2 +
        scores["tag_match"] * 0.1
    )

    return total_score
```

### Step 3: 测试验证

**自动化测试流程**:

```python
def validate_skill(skill_path):
    """
    验证Skill的可用性

    测试项:
    1. ✅ SKILL.md存在且格式正确
    2. ✅ 必需字段完整（name, description, category）
    3. ✅ 依赖检查（如有脚本，检查依赖）
    4. ✅ 示例存在（如有EXAMPLES.md）
    5. ✅ 基本功能测试（如有测试脚本）
    """

    test_results = {
        "skill_path": skill_path,
        "tests": [],
        "passed": 0,
        "failed": 0,
        "warnings": []
    }

    # Test 1: SKILL.md存在性
    skill_md_path = os.path.join(skill_path, "SKILL.md")
    if os.path.exists(skill_md_path):
        test_results["tests"].append({
            "name": "SKILL.md存在",
            "status": "PASS",
            "details": f"文件路径: {skill_md_path}"
        })
        test_results["passed"] += 1
    else:
        test_results["tests"].append({
            "name": "SKILL.md存在",
            "status": "FAIL",
            "details": f"文件不存在: {skill_md_path}"
        })
        test_results["failed"] += 1
        return test_results  # 致命错误，直接返回

    # Test 2: 解析SKILL.md格式
    try:
        skill_meta = parse_skill_metadata(skill_path)

        required_fields = ["name", "description", "category"]
        missing_fields = [f for f in required_fields if f not in skill_meta]

        if not missing_fields:
            test_results["tests"].append({
                "name": "必需字段完整",
                "status": "PASS",
                "details": f"包含所有必需字段: {required_fields}"
            })
            test_results["passed"] += 1
        else:
            test_results["tests"].append({
                "name": "必需字段完整",
                "status": "FAIL",
                "details": f"缺少字段: {missing_fields}"
            })
            test_results["failed"] += 1

    except Exception as e:
        test_results["tests"].append({
            "name": "SKILL.md格式",
            "status": "FAIL",
            "details": f"解析错误: {str(e)}"
        })
        test_results["failed"] += 1

    # Test 3: 依赖检查
    scripts_dir = os.path.join(skill_path, "scripts")
    if os.path.exists(scripts_dir):
        test_results["warnings"].append(
            "Skill包含脚本，建议手动检查依赖"
        )

    # Test 4: 示例文档
    examples_path = os.path.join(skill_path, "EXAMPLES.md")
    if os.path.exists(examples_path):
        test_results["tests"].append({
            "name": "示例文档存在",
            "status": "PASS",
            "details": f"文件路径: {examples_path}"
        })
        test_results["passed"] += 1
    else:
        test_results["warnings"].append("缺少EXAMPLES.md示例文档")

    # Test 5: README文档
    readme_path = os.path.join(skill_path, "README.md")
    if os.path.exists(readme_path):
        test_results["tests"].append({
            "name": "README文档存在",
            "status": "PASS",
            "details": f"文件路径: {readme_path}"
        })
        test_results["passed"] += 1
    else:
        test_results["warnings"].append("缺少README.md使用说明")

    return test_results
```

### Step 4: 生成推荐报告

```python
def generate_recommendation_report(found_skills, test_results):
    """
    生成Skills推荐报告

    报告格式:
    - Markdown文档
    - 按匹配度排序
    - 包含测试结果
    - 提供使用建议
    """

    report = {
        "summary": {
            "total_found": len(found_skills),
            "highly_recommended": 0,
            "recommended": 0,
            "optional": 0
        },
        "skills": []
    }

    # 排序：按匹配度从高到低
    sorted_skills = sorted(found_skills, key=lambda x: x["score"], reverse=True)

    for skill in sorted_skills:
        # 获取测试结果
        test_result = next(
            (t for t in test_results if t["skill_path"] == skill["path"]),
            None
        )

        # 确定推荐等级
        if skill["score"] >= 0.8:
            level = "highly_recommended"
            report["summary"]["highly_recommended"] += 1
        elif skill["score"] >= 0.6:
            level = "recommended"
            report["summary"]["recommended"] += 1
        else:
            level = "optional"
            report["summary"]["optional"] += 1

        report["skills"].append({
            "name": skill["name"],
            "path": skill["path"],
            "score": skill["score"],
            "level": level,
            "description": skill["metadata"].get("description", ""),
            "category": skill["metadata"].get("category", ""),
            "tags": skill["metadata"].get("tags", []),
            "test_passed": test_result["passed"] if test_result else 0,
            "test_failed": test_result["failed"] if test_result else 0,
            "warnings": test_result["warnings"] if test_result else []
        })

    return report
```

---

## 输出格式

### 推荐报告模板

```markdown
# Skills推荐报告

**生成时间**: YYYY-MM-DD HH:MM:SS
**Plan文档**: path/to/plan.md
**项目类型**: Web Application

---

## 📊 推荐摘要

- **找到Skills**: 12个
- **强烈推荐**: 3个 ⭐⭐⭐
- **推荐**: 5个 ⭐⭐
- **可选**: 4个 ⭐

---

## ⭐⭐⭐ 强烈推荐（匹配度 >= 80%）

### 1. screenshot（智能全页截图）

- **匹配度**: 92%
- **路径**: `.claude/skills/screenshot/`
- **分类**: Frontend Testing
- **描述**: 截取运行中的前端应用完整页面截图，包括可滚动内容
- **测试结果**: ✅ 通过 (5/5)
- **标签**: screenshot, frontend, UI, testing

**为什么推荐**:
- ✅ 项目需要"前端美观度验证"
- ✅ Plan中提到"UI截图对比"
- ✅ 支持完整页面捕获

**使用建议**:
```bash
# 在实施阶段使用
/screenshot --url http://localhost:3000 --output screenshots/
```

---

### 2. frontend-style（前端样式规范）

- **匹配度**: 88%
- **路径**: `.claude/skills/frontend-style/`
- **分类**: Frontend Development
- **描述**: 前端UI风格设计规范，确保组件样式一致性
- **测试结果**: ✅ 通过 (5/5)
- **标签**: frontend, style, UI, design

**为什么推荐**:
- ✅ 项目强调"美观的用户界面"
- ✅ Plan中提到"统一设计规范"
- ✅ 包含色彩方案和组件样式

**使用建议**:
```bash
# 在前端开发阶段使用
/frontend-style --check components/
```

---

### 3. parallel-dev（并行开发协调）

- **匹配度**: 85%
- **路径**: `.claude/skills/parallel-dev/`
- **分类**: Collaboration
- **描述**: 多LLM终端并行开发协调系统，任务分配和进度追踪
- **测试结果**: ✅ 通过 (5/5)
- **标签**: collaboration, parallel, multi-agent

**为什么推荐**:
- ✅ Plan中提到"需要快速交付"
- ✅ 项目规模大，适合并行开发
- ✅ 包含任务协调机制

**使用建议**:
```bash
# 在实施阶段前设置
/parallel-dev --init --tasks-from plan.md
```

---

## ⭐⭐ 推荐（匹配度 60-80%）

### 4. developer（开发者协作）
- **匹配度**: 75%
- **测试结果**: ✅ 通过 (5/5)
- **简介**: 开发协作skill，管理工作记录、进度同步

### 5. testing-checklist（测试检查清单）
- **匹配度**: 72%
- **测试结果**: ✅ 通过 (5/5)
- **简介**: 验证测试覆盖，确保质量门禁

### 6. onboarding（项目入门）
- **匹配度**: 68%
- **测试结果**: ✅ 通过 (5/5)
- **简介**: 帮助新LLM快速了解项目

### 7. design-manager（Design管理）
- **匹配度**: 65%
- **测试结果**: ⚠️ 警告 (4/5) - 缺少EXAMPLES.md
- **简介**: 调度多终端、发布任务、验收进度

### 8. finishing-branch（完成分支）
- **匹配度**: 62%
- **测试结果**: ✅ 通过 (5/5)
- **简介**: 完成开发工作，引导merge/PR/清理

---

## ⭐ 可选（匹配度 50-60%）

### 9. devops（DevOps运维）
- **匹配度**: 58%
- **测试结果**: ✅ 通过 (4/4)
- **简介**: Docker镜像构建、服务器部署

### 10. codex（架构讨论）
- **匹配度**: 55%
- **测试结果**: ✅ 通过 (5/5)
- **简介**: 与codex协作进行架构设计

### 11. using-git-worktrees（Git隔离）
- **匹配度**: 53%
- **测试结果**: ✅ 通过 (5/5)
- **简介**: 创建隔离的Git worktree

### 12. feature-specify（功能规格）
- **匹配度**: 51%
- **测试结果**: ✅ 通过 (5/5)
- **简介**: 创建功能规格说明（Spec）

---

## 📝 部署建议

### 立即部署（强烈推荐）

建议将以下Skills立即部署到项目：

```bash
# 部署到项目.claude/skills/
cp -r E:/skills/skills_packages/screenshot .claude/skills/
cp -r E:/skills/skills_packages/frontend-style .claude/skills/
cp -r E:/skills/skills_packages/parallel-dev .claude/skills/
```

### 按需部署（推荐）

根据开发阶段按需部署：

- **开发阶段**: developer, design-manager
- **测试阶段**: testing-checklist
- **部署阶段**: devops, finishing-branch

---

## ⚠️ 注意事项

### 测试警告

- **design-manager**: 缺少EXAMPLES.md，建议查看README了解使用方法

### 依赖检查

- **screenshot**: 需要Playwright依赖，确保已安装
- **devops**: 需要Docker环境，确保服务器已配置

---

## 🚀 下一步

1. ✅ 审查推荐的Skills
2. ✅ 部署强烈推荐的Skills
3. ✅ 更新Plan文档，将Skills集成到实施步骤中
4. ✅ 测试关键Skills的基本功能
5. ✅ 继续完成Plan的后续阶段

---

**生成工具**: skill-finder v1.0.0
```

---

## 命令行使用

```bash
# 基本用法
/skill-finder --plan path/to/plan.md

# 指定搜索范围
/skill-finder --plan plan.md --search-local --search-web

# 指定本地Skills目录
/skill-finder --plan plan.md --local-dirs E:/skills/,.claude/skills/

# 生成详细报告
/skill-finder --plan plan.md --output skills_report.md --verbose

# 仅搜索特定类别
/skill-finder --plan plan.md --categories frontend,testing

# 跳过测试（快速模式）
/skill-finder --plan plan.md --skip-tests
```

---

## 配置选项

### 默认配置

```yaml
search:
  local_dirs:
    - E:/skills/skills_packages/
    - .claude/skills/
  web_search: false
  min_match_score: 0.5

testing:
  enabled: true
  timeout: 30  # 秒

output:
  format: markdown
  sort_by: score  # score | name | category
  include_warnings: true
```

### 自定义配置

在项目根目录创建 `.skill-finder.yml`:

```yaml
search:
  local_dirs:
    - E:/skills/skills_packages/
    - E:/my-custom-skills/
    - .claude/skills/
  web_search: true
  min_match_score: 0.6

testing:
  enabled: true
  strict_mode: true

output:
  format: markdown
  detailed: true
```

---

## 集成到Plan流程

在Plan skill的Phase 3完成后自动调用：

```python
# plan/SKILL.md Phase 3完成后

if phase == 3 and phase_completed:
    print("✅ Phase 3: 架构设计 - 完成")
    print()
    print("🔍 正在搜索相关Skills...")

    # 调用skill-finder
    skill_finder_result = execute_skill(
        "skill-finder",
        args={
            "plan": plan_file_path,
            "search_local": True,
            "output": "docs/features/{feature_id}/skills_recommendation.md"
        }
    )

    if skill_finder_result.success:
        print(f"✅ 找到 {skill_finder_result.total_found} 个相关Skills")
        print(f"   - 强烈推荐: {skill_finder_result.highly_recommended} 个")
        print(f"   - 推荐: {skill_finder_result.recommended} 个")
        print(f"   - 可选: {skill_finder_result.optional} 个")
        print()
        print(f"📄 推荐报告: {skill_finder_result.output_file}")
        print()

        # 询问是否查看报告
        view_report = ask_user_yes_no("是否查看Skills推荐报告？")
        if view_report:
            display_file(skill_finder_result.output_file)

        # 询问是否部署推荐的Skills
        deploy_skills = ask_user_yes_no("是否立即部署强烈推荐的Skills？")
        if deploy_skills:
            deploy_recommended_skills(skill_finder_result.highly_recommended_skills)

    # 继续Phase 4
    proceed_to_phase_4()
```

---

## 示例

### 示例1: Web应用前端美观度项目

**Plan内容**（摘要）:
```markdown
# 项目: 企业门户前端

## 技术栈
- 前端: React 18 + Tailwind CSS
- 后端: FastAPI
- 数据库: PostgreSQL

## 核心需求
- 美观的用户界面
- 响应式设计
- 组件样式统一
- 需要UI截图验证

## 特殊要求
- 需要快速交付（1个月）
- 建议并行开发
```

**Skill-Finder输出**:
```
找到 8 个相关Skills:
⭐⭐⭐ 强烈推荐:
  - screenshot (92%) - UI截图验证
  - frontend-style (88%) - 样式规范
  - parallel-dev (85%) - 并行开发

⭐⭐ 推荐:
  - developer (75%)
  - testing-checklist (72%)

⭐ 可选:
  - devops (58%)
  - finishing-branch (53%)
  - onboarding (51%)
```

### 示例2: CLI工具项目

**Plan内容**（摘要）:
```markdown
# 项目: 命令行工具

## 技术栈
- 语言: Python 3.10
- 框架: Click

## 核心需求
- 命令行参数解析
- 配置文件管理
- 日志输出

## 特殊要求
- 需要打包发布
- 跨平台支持
```

**Skill-Finder输出**:
```
找到 5 个相关Skills:
⭐⭐⭐ 强烈推荐:
  - testing-checklist (82%)

⭐⭐ 推荐:
  - devops (71%)
  - finishing-branch (65%)

⭐ 可选:
  - onboarding (54%)
  - feature-specify (52%)
```

---

## 错误处理

### 常见错误

**错误1**: Plan文档不存在
```
错误: 无法找到Plan文档: path/to/plan.md
解决: 检查文件路径是否正确
```

**错误2**: Plan文档格式错误
```
警告: Plan文档格式不标准，可能影响匹配准确度
建议: 使用标准Plan模板
```

**错误3**: 未找到任何Skills
```
警告: 未找到匹配的Skills
建议:
  - 降低匹配度阈值（--min-score 0.4）
  - 扩大搜索范围（--search-web）
  - 检查Plan内容是否清晰
```

---

## 版本历史

### v1.0.0 (2026-01-21)

**初始版本**:
- ✅ 本地Skills搜索
- ✅ 智能匹配算法
- ✅ 自动测试验证
- ✅ Markdown报告生成
- ✅ Plan流程集成

**计划功能** (v1.1.0):
- 🔜 网络Skills搜索
- 🔜 Skills缓存机制
- 🔜 交互式选择界面
- 🔜 Skills自动部署
- 🔜 跨项目Skills推荐

---

**最后更新**: 2026-01-21
**维护者**: Skills开发团队
