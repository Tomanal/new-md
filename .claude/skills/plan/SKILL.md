---
name: plan
description: 功能规划系统 - 完整的需求分析、技术调研、方案设计流程，支持明确需求和探索式两种模式
category: Planning
tags: [planning, design, research, architecture]

# Plan工具包记录（自动部署到项目.claude/skills/）
plan_tools:
  - web-research      # 网络调研 - 搜索技术方案和最佳实践
  - github-search     # GitHub搜索 - 搜索和分析开源项目
  - clone-reference   # 克隆参考项目 - 将开源项目克隆到feature/reference/
  - minimal-demo      # 最小化验证 - 创建快速可行性验证demo
  - tech-comparison   # 技术方案对比 - 系统化对比多个技术方案
  - skill-finder      # Skills搜索 - 基于Plan搜索相关Skills并生成推荐报告 ⭐
  - browser-collab    # 浏览器协作Plan - 通过Google MCP向网页版AI（Kimi/Gemini/GPT）收集Plan建议 ⭐

# plan优先使用工具包中的skills（其他skills也可以使用这些工具）
plan_tools_priority: true

# 工具部署状态跟踪文件
plan_tools_deployment_marker: .claude/.plan_tools_deployed
---

# Plan - 功能规划系统

## 概述

Plan系统是功能开发的起点，提供从需求分析到实施计划的完整流程。支持两种模式：
1. **明确模式**: 需求清晰，直接生成实施计划
2. **探索模式**: 需求模糊，通过交互式调研、测试逐步构建设计

## 使用时机

**必须使用** (🔴强制):
- 开发任何新功能前
- 重大架构变更前
- 技术选型决策前

**不使用**:
- 简单Bug修复
- 文档更新
- 代码格式调整

## 调用方式

### 方式1: 明确模式（需求清晰）

```bash
# 直接提供需求
/plan "实现规则库管理功能，支持规则的CRUD、分类、版本管理"

# 从文件读取需求
/plan --spec docs/requirements/rule-library.md

# 指定功能编号
/plan --id 005 "实现规则库管理功能"
```

### 方式2: 探索模式（需求模糊）

```bash
# 启动探索模式
/plan --explore "想实现一个智能推荐系统，但不确定用什么技术"

# 交互式规划
/plan --interactive
```

## Plan工具包机制

### 工具包本质

Plan工具包中的每个工具都是**完整的Skill**，不是plan独享的，而是部署到项目中供所有skills共享使用。

**位置**：
- **源码位置**：`.claude/skills/plan/tools/` - plan skill包中的工具skills
- **部署位置**：项目`.claude/skills/` - 首次运行plan时自动部署到项目

### 首次运行部署

当项目**第一次运行plan skill**时：

```python
def deploy_plan_tools_on_first_run():
    """
    检查并部署plan工具包
    """

    # 检查部署标记
    deployed_marker = ".claude/.plan_tools_deployed"

    if os.path.exists(deployed_marker):
        print("✅ Plan工具包已部署")
        return

    print("🔧 首次运行plan，正在部署工具包...")

    # 从plan skill源码复制工具到项目skills
    source_tools_dir = os.path.join(PLAN_SKILL_DIR, "tools")
    target_skills_dir = ".claude/skills"

    # 部署每个工具
    deployed_tools = []

    for tool_file in glob(f"{source_tools_dir}/*/SKILL.md"):
        tool_name = os.path.basename(os.path.dirname(tool_file))

        # 复制整个工具目录
        source_tool_dir = os.path.dirname(tool_file)
        target_tool_dir = f"{target_skills_dir}/{tool_name}"

        if not os.path.exists(target_tool_dir):
            shutil.copytree(source_tool_dir, target_tool_dir)
            deployed_tools.append(tool_name)
            print(f"  ✅ 已部署工具: {tool_name}")
        else:
            print(f"  ⏭️  工具已存在: {tool_name}")

    # 创建部署标记
    with open(deployed_marker, "w") as f:
        f.write(f"部署时间: {datetime.now()}\n")
        f.write(f"部署工具: {', '.join(deployed_tools)}\n")

    print(f"✅ Plan工具包部署完成，共部署 {len(deployed_tools)} 个工具")

    # 记录到plan.md（当前plan skill的元数据）
    update_plan_metadata_with_tools(deployed_tools)
```

### 初始工具包（内置7个）

首次运行plan时会自动部署以下工具到`.claude/skills/`：

1. **web-research** - 网络调研
   - 搜索技术方案、最佳实践
   - 使用WebSearch工具
   - 输出到feature/research.md
   - 可被其他skills调用

2. **github-search** - GitHub项目搜索
   - 搜索开源项目并分析
   - 评估项目质量
   - 输出到feature/research.md
   - 可被其他skills调用

3. **clone-reference** - 克隆参考项目
   - 克隆项目到feature/reference/
   - 自动分析项目结构
   - 生成ANALYSIS.md
   - 可被其他skills调用

4. **minimal-demo** - 最小化验证
   - 创建快速验证demo
   - 支持前端/后端/全栈
   - 输出到feature/test/minimal-demo/
   - 可被其他skills调用

5. **tech-comparison** - 技术方案对比
   - 多维度评分对比
   - 生成对比表格和推荐
   - 输出到feature/research.md
   - 可被其他skills调用

6. **skill-finder** - Skills搜索 ⭐
   - 基于完整Plan搜索相关Skills
   - 智能匹配（关键词、技术栈、用途、标签）
   - 自动化测试验证
   - 生成Markdown推荐报告
   - 可被其他skills调用

7. **browser-collab** - 浏览器协作Plan ⭐
   - 通过Google MCP控制浏览器
   - 向网页版AI（Kimi/Gemini/GPT）收集Plan建议
   - 对比分析多个AI的建议
   - 生成综合建议报告
   - 可被其他skills调用

### 工具调用机制

Plan调用工具时，**从项目.claude/skills/中查找**，而不是从plan/tools/：

```python
def call_plan_tool(tool_name, args):
    """
    调用plan工具

    优先级:
    1. 检查是否在plan工具包记录中（plan.md metadata）
    2. 从项目.claude/skills/中调用
    3. 如果工具不存在，提示用户安装
    """

    # 读取plan.md中记录的工具包
    plan_tools = get_plan_tools_from_metadata()

    if tool_name in plan_tools:
        # 优先使用plan工具包中的工具
        print(f"🔧 使用plan工具: {tool_name}")
    else:
        print(f"💡 使用项目skill: {tool_name}")

    # 从项目skills目录调用
    tool_skill_path = f".claude/skills/{tool_name}/SKILL.md"

    if not os.path.exists(tool_skill_path):
        raise ToolNotFoundError(
            f"工具 {tool_name} 未安装\n"
            f"运行 /plan-tools add {tool_name} 安装"
        )

    # 调用skill（通过Skill工具）
    return invoke_skill(tool_name, args)
```

### 添加自定义工具

通过 `/plan-tools add` 添加新工具：

```bash
# 添加工具
/plan-tools add path/to/custom-tool/

# 工具会被:
# 1. 复制到 .claude/skills/custom-tool/
# 2. 记录到 plan skill的元数据中
# 3. plan可以直接调用
```

**添加流程**：

```python
def add_plan_tool(tool_source_path):
    """
    添加新的plan工具
    """

    # 1. 验证工具格式（必须是完整的skill）
    if not validate_skill_format(tool_source_path):
        raise ValueError("必须是完整的Skill目录，包含SKILL.md")

    # 2. 提取工具名称
    tool_name = extract_skill_name(tool_source_path)

    # 3. 复制到项目skills
    target_path = f".claude/skills/{tool_name}"

    if os.path.exists(target_path):
        confirm = ask_yes_no(f"工具 {tool_name} 已存在，是否覆盖？")
        if not confirm:
            return

    shutil.copytree(tool_source_path, target_path)
    print(f"✅ 工具已安装到: {target_path}")

    # 4. 记录到plan.md的metadata
    add_tool_to_plan_metadata(tool_name)
    print(f"✅ 已添加到plan工具包记录")

    # 5. 显示工具信息
    display_skill_info(tool_name)
```

### Plan工具包记录（Plan.md Metadata）

Plan skill的SKILL.md文件头部记录当前工具包：

```yaml
---
name: plan
description: 功能规划系统
category: Planning
tags: [planning, design, research, architecture]

# Plan工具包记录
plan_tools:
  - web-research      # 网络调研
  - github-search     # GitHub搜索
  - clone-reference   # 克隆参考项目
  - minimal-demo      # 最小化验证
  - tech-comparison   # 技术方案对比
  # 用户添加的工具会追加到这里

plan_tools_priority: true  # plan优先使用工具包中的skills
---
```

### 工具调用优先级

当plan需要调用某个功能时：

```
plan需要调用功能X
  ↓
检查plan_tools列表中是否有X？
  ├─ 是 → 优先使用（即使项目中有同名skill）
  └─ 否 → 使用项目中的skill（如果有）
```

**示例**：

```python
# plan中调用web-research
call_plan_tool("web-research", {"query": "React状态管理"})

# 实际调用路径:
# 1. 检查plan_tools元数据 → web-research在列表中
# 2. 调用 .claude/skills/web-research/SKILL.md
# 3. 标记为"使用plan工具"

# plan中调用其他skill（如需要截图）
call_skill("screenshot", {"url": "http://localhost:3000"})

# 实际调用路径:
# 1. 检查plan_tools元数据 → screenshot不在列表中
# 2. 调用 .claude/skills/screenshot/SKILL.md
# 3. 标记为"使用项目skill"
```

### 工具包可扩展

**内置工具可扩展**：
- MCP工具集成（如Google MCP）
- 脚本工具（Bash/Python脚本封装为skill）
- 测试工具（性能测试、安全扫描等）
- API调用工具（测试第三方API）
- 数据分析工具（分析日志、性能数据等）

**工具格式要求**：

每个工具必须是完整的skill目录结构：

```
tool-name/
├── SKILL.md           # 必需，skill定义
├── scripts/           # 可选，脚本文件
│   └── main.py
├── templates/         # 可选，模板文件
│   └── output.md
└── README.md          # 可选，详细说明
```

## Plan固定流程

### Phase 0: 启动与需求确认

#### 0.1 检测模式

```python
def detect_plan_mode(user_input):
    """
    判断使用哪种模式

    明确模式: 用户提供了详细需求或spec文档
    探索模式: 用户需求模糊，包含"不确定"、"不知道"等词
    """

    unclear_keywords = ["不确定", "不知道", "不清楚", "想做", "考虑"]

    if any(keyword in user_input for keyword in unclear_keywords):
        return "explore"  # 探索模式

    if "--explore" in user_input or "--interactive" in user_input:
        return "explore"

    return "clear"  # 明确模式
```

#### 0.2 创建Feature目录

```bash
# 获取或生成功能编号
if [ -z "$feature_id" ]; then
    # 自动生成编号（基于现有最大编号+1）
    max_id=$(ls docs/features/ | grep -oP '^\d+' | sort -n | tail -1)
    feature_id=$(printf "%03d" $((max_id + 1)))
fi

# 生成功能名称slug
feature_slug=$(echo "$feature_name" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')

# 创建目录
feature_dir="docs/features/${feature_id}-${feature_slug}"
mkdir -p "$feature_dir"/{test,reference}

echo "📁 已创建功能目录: $feature_dir"
```

#### 0.3 需求确认

```python
# 使用AskUserQuestion确认需求
questions = [
    {
        "question": "请确认这个功能的核心需求是什么？",
        "header": "需求确认",
        "multiSelect": false,
        "options": [
            {
                "label": "需求已明确 (Recommended)",
                "description": "我已经清楚功能要做什么，直接开始规划"
            },
            {
                "label": "需要调研探索",
                "description": "需求还不够明确，需要技术调研和可行性验证"
            }
        ]
    }
]

mode = ask_user(questions)
```

### Phase 1: 需求分析（Spec阶段）

#### 明确模式：

```python
# 直接生成spec.md
def generate_spec_from_requirement(requirement):
    """
    基于用户需求生成规格说明

    使用Given-When-Then格式
    """

    spec = f"""# {feature_name}

## 功能概述

{extract_summary(requirement)}

## 需求背景 (WHY)

### 业务价值
{extract_business_value(requirement)}

### 用户痛点
{extract_pain_points(requirement)}

## 功能需求 (WHAT)

### 核心功能
{extract_core_features(requirement)}

### 用户故事

{generate_user_stories(requirement)}

## 成功标准 (Success Criteria)

验收标准（Given-When-Then格式）:

{generate_acceptance_criteria(requirement)}

## 非功能需求

- **性能**: {extract_performance_requirements(requirement)}
- **安全**: {extract_security_requirements(requirement)}
- **可用性**: {extract_usability_requirements(requirement)}

## 约束条件

{extract_constraints(requirement)}

## 不包含的功能 (Out of Scope)

{extract_out_of_scope(requirement)}
"""

    write_file(f"{feature_dir}/spec.md", spec)
    return spec
```

#### 探索模式：

```python
# 交互式构建spec
def interactive_spec_building():
    """
    通过多轮对话逐步构建spec
    """

    spec_draft = {}

    # 第1轮：理解核心需求
    spec_draft["summary"] = ask_user("请用一句话描述这个功能要解决什么问题？")

    # 第2轮：业务价值
    spec_draft["business_value"] = ask_user("这个功能能给用户带来什么价值？")

    # 第3轮：初步用户故事
    spec_draft["user_stories"] = ask_user("用户会如何使用这个功能？（描述具体场景）")

    # 生成初步spec
    draft_spec = generate_spec_template(spec_draft)

    # 展示给用户确认
    print("基于您的描述，我整理了初步的功能规格：")
    print(draft_spec)

    # 询问是否需要调整
    needs_adjustment = ask_yes_no("是否需要调整？")

    if needs_adjustment:
        # 继续交互式调整
        draft_spec = refine_spec_interactively(draft_spec)

    write_file(f"{feature_dir}/spec.md", draft_spec)
    return draft_spec
```

#### 运行spec-checklist验证

```bash
# 自动调用spec-checklist验证spec质量
echo "📝 正在验证spec质量..."

# 调用spec-checklist skill
/spec-checklist "$feature_dir/spec.md"

# 如果验证失败，返回修改
if [ $? -ne 0 ]; then
    echo "❌ Spec质量验证未通过，请修改后继续"
    exit 1
fi

echo "✅ Spec质量验证通过"
```

### Phase 2: 技术调研（探索模式专属）

**明确模式跳过此阶段，探索模式深入调研**

#### 2.1 技术方案搜索

```python
# 使用web-research工具
def research_technical_solutions(feature_spec):
    """
    基于spec搜索技术方案
    """

    # 提取关键技术点
    tech_keywords = extract_tech_keywords(feature_spec)

    # Web搜索
    search_queries = [
        f"{keyword} 实现方案",
        f"{keyword} 最佳实践",
        f"{keyword} 技术选型"
    ]

    research_results = []

    for query in search_queries:
        results = web_search(query, limit=5)
        research_results.extend(results)

    # 整理研究结果
    research_doc = format_research_results(research_results)

    write_file(f"{feature_dir}/research.md", research_doc)

    return research_results
```

#### 2.2 GitHub项目搜索

```python
# 使用github-search工具
def search_github_projects(keywords):
    """
    在GitHub搜索相关开源项目
    """

    projects = github_search(
        query=f"{keywords} stars:>100",
        sort="stars",
        limit=10
    )

    # 分析项目
    analyzed_projects = []

    for project in projects:
        analysis = {
            "name": project.name,
            "url": project.url,
            "stars": project.stars,
            "language": project.language,
            "description": project.description,
            "last_update": project.updated_at,
            "assessment": assess_project_quality(project)
        }
        analyzed_projects.append(analysis)

    # 生成项目列表文档
    projects_doc = format_projects_list(analyzed_projects)

    append_to_file(f"{feature_dir}/research.md", "\n\n## GitHub开源项目\n\n" + projects_doc)

    return analyzed_projects
```

#### 2.3 选择参考项目

```python
# 询问用户选择参考项目
def select_reference_projects(projects):
    """
    让用户选择要深入研究的项目
    """

    options = [
        {
            "label": project["name"],
            "description": f"{project['stars']} stars - {project['description'][:50]}"
        }
        for project in projects[:5]  # 最多展示5个
    ]

    question = {
        "question": "选择要深入研究的参考项目（可多选）",
        "header": "参考项目",
        "multiSelect": True,
        "options": options
    }

    selected = ask_user([question])

    return selected
```

#### 2.4 克隆参考项目

```python
# 使用clone-reference工具
def clone_reference_projects(selected_projects):
    """
    克隆选中的项目到reference目录
    """

    for project in selected_projects:
        print(f"📥 正在克隆项目: {project['name']}")

        # 克隆到reference目录
        target_dir = f"{feature_dir}/reference/{project['name']}"

        git_clone(
            url=project["url"],
            target=target_dir,
            depth=1  # 浅克隆，节省空间
        )

        # 生成项目分析文档
        project_analysis = analyze_cloned_project(target_dir)

        write_file(
            f"{target_dir}/ANALYSIS.md",
            project_analysis
        )

        print(f"✅ 已克隆并分析: {project['name']}")
```

#### 2.5 技术方案对比

```python
# 使用tech-comparison工具
def compare_technical_solutions(solutions):
    """
    对比多个技术方案
    """

    comparison = {
        "solutions": solutions,
        "criteria": [
            "学习曲线",
            "性能",
            "社区活跃度",
            "文档完善度",
            "与现有技术栈契合度",
            "长期维护性"
        ]
    }

    # 对每个方案评分
    for solution in solutions:
        solution["scores"] = rate_solution(solution, comparison["criteria"])

    # 生成对比表格
    comparison_table = generate_comparison_table(comparison)

    # 生成推荐
    recommended = select_recommended_solution(solutions)

    comparison_doc = f"""## 技术方案对比

{comparison_table}

## 推荐方案

**推荐**: {recommended["name"]}

**理由**:
{recommended["reasoning"]}
"""

    append_to_file(f"{feature_dir}/research.md", "\n\n" + comparison_doc)

    return recommended
```

#### 2.6 网页版AI协作（可选）⭐

```python
# 使用browser-collab工具向网页版AI收集Plan建议
def collect_ai_suggestions_via_browser(spec, research_results):
    """
    通过浏览器向多个网页版AI收集Plan建议

    前置条件：
    - Google MCP已配置
    - 用户已登录Kimi/Gemini/GPT账号
    """

    print("🌐 Phase 2.6: 向网页版AI收集建议（可选）")

    # 询问用户是否使用此功能
    use_browser_collab = ask_yes_no(
        "是否向网页版AI（Kimi/Gemini/GPT）收集Plan建议？\n"
        "这需要Google MCP配置和已登录的AI账号。"
    )

    if not use_browser_collab:
        print("  ⏭️  跳过网页版AI协作")
        return None

    # 准备发送给AI的消息
    message_to_ais = f"""请帮我设计以下功能的实施方案：

## 功能需求
{spec['summary']}

## 技术背景
{format_tech_context(research_results)}

## 已调研的方案
{format_researched_solutions(research_results)}

请提供：
1. 你推荐的技术方案
2. 架构设计建议
3. 实施步骤概述
4. 需要注意的风险点
"""

    print("  🔧 准备消息内容...")
    print(f"  📤 将向以下AI平台发送:")
    print("     - Kimi (月之暗面)")
    print("     - Gemini (Google)")
    print("     - ChatGPT (OpenAI)")

    # 调用browser-collab工具
    browser_collab_result = run_command(
        f"python .claude/skills/browser-collab/scripts/collect_suggestions.py "
        f"--message \"{message_to_ais}\" "
        f"--platforms kimi gemini gpt "
        f"--output {feature_dir}/ai_suggestions.md"
    )

    print(f"  ✅ AI建议已收集: {feature_dir}/ai_suggestions.md")

    # 读取收集到的建议
    with open(f"{feature_dir}/ai_suggestions.md", 'r', encoding='utf-8') as f:
        ai_suggestions = f.read()

    # 分析和整合建议
    print("  📊 分析AI建议...")
    analysis = analyze_ai_suggestions(ai_suggestions)

    print(f"""
  📊 分析结果:
     - 共识方案: {analysis.get('consensus_solutions', '无明显共识')}
     - 独特见解: {len(analysis.get('unique_insights', []))} 个
     - 风险提示: {len(analysis.get('risk_warnings', []))} 个
    """)

    # 将分析结果追加到research.md
    analysis_doc = f"""## 网页版AI建议汇总

### 参与AI
- Kimi (月之暗面)
- Gemini (Google)
- ChatGPT (OpenAI)

### 共识方案
{format_consensus_solutions(analysis.get('consensus_solutions', []))}

### 独特见解
{format_unique_insights(analysis.get('unique_insights', []))}

### 风险提示
{format_risk_warnings(analysis.get('risk_warnings', []))}

### 详细内容
详见: [ai_suggestions.md](ai_suggestions.md)
"""

    append_to_file(f"{feature_dir}/research.md", "\n\n" + analysis_doc)

    # 询问是否需要根据AI建议调整方案
    need_adjust = ask_yes_no(
        "根据AI建议，是否需要调整技术方案？"
    )

    if need_adjust:
        print("  🔄 返回方案对比阶段...")
        return "adjust_solution"

    return analysis


def analyze_ai_suggestions(ai_suggestions):
    """
    分析多个AI的建议，提取共识和独特见解
    """

    # TODO: 实现智能分析逻辑
    # 1. 提取每个AI推荐的技术栈
    # 2. 识别共同推荐的方案
    # 3. 提取独特的见解和建议
    # 4. 汇总所有风险提示

    return {
        "consensus_solutions": [],
        "unique_insights": [],
        "risk_warnings": []
    }
```

**使用场景**：
- ✅ 需要多个AI的不同视角
- ✅ 技术选型犹豫不决时
- ✅ 想要了解业界主流做法
- ✅ 需要验证自己的技术决策

**注意事项**：
- 需要提前配置Google MCP
- 需要在浏览器中登录Kimi/Gemini/GPT账号
- 每个AI的响应时间可能较长（1-2分钟）
- AI建议仅供参考，最终决策需结合项目实际情况

### Phase 3: 最小化验证（探索模式关键步骤）

#### 3.1 创建验证Demo

```python
# 使用minimal-demo工具
def create_minimal_demo(selected_solution):
    """
    创建最小化可行性验证demo
    """

    print(f"🔬 创建最小化验证demo: {selected_solution['name']}")

    # 在test目录创建demo
    demo_dir = f"{feature_dir}/test/minimal-demo"
    mkdir(demo_dir)

    # 根据技术方案类型生成demo代码
    if selected_solution["type"] == "frontend":
        demo_code = generate_frontend_demo(selected_solution)
        write_file(f"{demo_dir}/Demo.jsx", demo_code)
        write_file(f"{demo_dir}/package.json", generate_package_json(selected_solution))

    elif selected_solution["type"] == "backend":
        demo_code = generate_backend_demo(selected_solution)
        write_file(f"{demo_dir}/demo.py", demo_code)
        write_file(f"{demo_dir}/requirements.txt", generate_requirements(selected_solution))

    # 生成README说明如何运行
    demo_readme = f"""# 最小化验证Demo

## 目的

验证 {selected_solution['name']} 方案的可行性。

## 运行方式

```bash
{generate_run_instructions(selected_solution)}
```

## 验证要点

{generate_validation_points(selected_solution)}

## 预期结果

{generate_expected_results(selected_solution)}
"""

    write_file(f"{demo_dir}/README.md", demo_readme)

    print(f"✅ Demo已创建: {demo_dir}")
    print(f"📖 查看运行说明: {demo_dir}/README.md")

    return demo_dir
```

#### 3.2 运行验证

```python
def run_validation(demo_dir):
    """
    运行验证demo
    """

    print("🚀 开始运行验证demo...")

    # 询问用户是否需要帮助运行
    need_help = ask_yes_no("是否需要我帮助运行demo？")

    if need_help:
        # 自动安装依赖和运行
        if exists(f"{demo_dir}/package.json"):
            run_command(f"cd {demo_dir} && npm install && npm start")
        elif exists(f"{demo_dir}/requirements.txt"):
            run_command(f"cd {demo_dir} && pip install -r requirements.txt && python demo.py")
    else:
        print(f"请手动运行demo，参考: {demo_dir}/README.md")

    # 等待用户验证完成
    validation_result = ask_user("验证结果如何？请描述：")

    # 记录验证结果
    validation_record = f"""## 验证记录

**日期**: {datetime.now().strftime("%Y-%m-%d")}
**方案**: {selected_solution['name']}

**验证结果**:
{validation_result}

**结论**: {"✅ 方案可行" if "成功" in validation_result or "可行" in validation_result else "❌ 需要调整"}
"""

    append_to_file(f"{feature_dir}/research.md", "\n\n" + validation_record)

    return validation_result
```

#### 3.3 验证失败处理

```python
def handle_validation_failure():
    """
    如果验证失败，返回调研阶段
    """

    print("⚠️  验证未通过，需要重新评估技术方案")

    retry_options = [
        {
            "label": "尝试其他技术方案",
            "description": "从之前调研的方案中选择另一个"
        },
        {
            "label": "深入研究当前方案",
            "description": "分析失败原因，调整实现方式"
        },
        {
            "label": "重新调研",
            "description": "寻找新的技术方案"
        }
    ]

    choice = ask_user_choice("选择下一步行动", retry_options)

    if choice == 0:  # 尝试其他方案
        return "select_alternative"
    elif choice == 1:  # 深入研究
        return "deep_dive"
    else:  # 重新调研
        return "research_again"
```

### Phase 4: 技术选型决策

#### 4.1 明确模式：快速选型

```python
def quick_tech_selection(spec):
    """
    基于现有技术栈和spec快速选型
    """

    # 读取项目技术栈
    current_stack = read_tech_stack("project.md")

    # 基于spec推荐技术
    recommendations = recommend_tech_stack(spec, current_stack)

    # 生成技术选型文档
    tech_selection = f"""## 技术选型

### 推荐技术栈

{format_tech_recommendations(recommendations)}

### 选型理由

{generate_selection_reasoning(recommendations)}
"""

    write_file(f"{feature_dir}/decisions.md", tech_selection)

    return recommendations
```

#### 4.2 探索模式：确认最终选型

```python
def confirm_tech_selection(research_results, validation_results):
    """
    基于调研和验证结果确认最终技术选型
    """

    # 生成技术决策文档
    tech_decision = f"""## 技术决策

### 最终选型

{format_final_selection(validated_solution)}

### 决策依据

1. **调研结果**
   {summarize_research(research_results)}

2. **验证结果**
   {summarize_validation(validation_results)}

3. **对比分析**
   {summarize_comparison()}

### 风险与缓解

{identify_risks_and_mitigations(validated_solution)}

### 学习资源

{collect_learning_resources(validated_solution)}
"""

    write_file(f"{feature_dir}/decisions.md", tech_decision)

    return validated_solution
```

### Phase 5: 架构设计

```python
def design_architecture(spec, tech_stack):
    """
    设计功能架构
    """

    print("🏗️  Phase 5: 架构设计")

    architecture = {}

    # 5.1 模块划分
    architecture["modules"] = design_modules(spec)

    # 5.2 数据模型设计
    architecture["data_models"] = design_data_models(spec)

    # 5.3 API设计
    architecture["apis"] = design_apis(spec, architecture["modules"])

    # 5.4 前端组件设计
    if "frontend" in tech_stack:
        architecture["components"] = design_components(spec)

    # 5.5 生成架构图
    architecture_diagram = generate_architecture_diagram(architecture)

    # 生成架构文档
    arch_doc = f"""## 架构设计

### 整体架构

{architecture_diagram}

### 模块划分

{format_modules(architecture["modules"])}

### 数据模型

{format_data_models(architecture["data_models"])}

### API设计

{format_apis(architecture["apis"])}

{format_components(architecture.get("components", [])) if "components" in architecture else ""}

### 关键流程

{generate_sequence_diagrams(spec, architecture)}
"""

    # 追加到decisions.md或创建architecture.md
    append_to_file(f"{feature_dir}/decisions.md", "\n\n" + arch_doc)

    return architecture
```

### Phase 5.5: Skills搜索与推荐 ⭐

```python
def search_relevant_skills(feature_dir, spec, architecture, tech_stack):
    """
    基于完整的Plan搜索相关Skills

    在架构设计完成后、实施计划前调用
    帮助识别可以加速开发的Skills
    """

    print("🔍 Phase 5.5: 搜索相关Skills")

    # 5.5.1 准备Plan文档路径
    plan_draft_path = f"{feature_dir}/plan-draft.md"

    # 生成临时Plan草稿（包含spec、架构、技术栈）
    plan_draft = generate_plan_draft(spec, architecture, tech_stack)
    write_file(plan_draft_path, plan_draft)

    # 5.5.2 调用skill-finder工具
    print("  🔧 调用skill-finder搜索...")

    skills_recommendation_json = f"{feature_dir}/skills_recommendation.json"
    test_results_json = f"{feature_dir}/test_results.json"
    skills_report_md = f"{feature_dir}/skills_recommendation.md"

    # 执行搜索
    run_command(
        f"python .claude/skills/skill-finder/scripts/find_skills.py "
        f"{plan_draft_path} {skills_recommendation_json}"
    )

    # 5.5.3 测试找到的Skills
    print("  🧪 测试Skills可用性...")

    run_command(
        f"python .claude/skills/skill-finder/scripts/test_skill.py "
        f"{skills_recommendation_json} {test_results_json}"
    )

    # 5.5.4 生成推荐报告
    print("  📊 生成推荐报告...")

    run_command(
        f"python .claude/skills/skill-finder/scripts/generate_report.py "
        f"{skills_recommendation_json} {test_results_json} "
        f"{plan_draft_path} {skills_report_md}"
    )

    print(f"  ✅ Skills推荐报告已生成: {skills_report_md}")

    # 5.5.5 读取推荐结果
    with open(skills_recommendation_json, 'r', encoding='utf-8') as f:
        recommendation_data = json.load(f)

    summary = recommendation_data.get("summary", {})

    print(f"""
  📊 搜索结果:
     - 找到Skills: {summary.get('total', 0)} 个
     - 强烈推荐: {summary.get('highly_recommended', 0)} 个 ⭐⭐⭐
     - 推荐: {summary.get('recommended', 0)} 个 ⭐⭐
     - 可选: {summary.get('optional', 0)} 个 ⭐
""")

    # 5.5.6 询问用户是否查看报告
    view_report = ask_yes_no("是否查看Skills推荐报告？")

    if view_report:
        display_markdown_file(skills_report_md)

    # 5.5.7 询问是否部署推荐的Skills
    if summary.get('highly_recommended', 0) > 0:
        deploy_skills = ask_yes_no(
            f"发现 {summary['highly_recommended']} 个强烈推荐的Skills，"
            f"是否立即部署到项目？"
        )

        if deploy_skills:
            deploy_recommended_skills(recommendation_data)

    return recommendation_data


def generate_plan_draft(spec, architecture, tech_stack):
    """
    生成临时Plan草稿供skill-finder分析
    """

    draft = f"""# {spec.get('name', 'Feature')} - Plan草稿

## 功能概述

{spec.get('summary', '')}

## 需求背景

{spec.get('business_value', '')}

## 技术栈

{format_tech_stack_for_plan(tech_stack)}

## 架构设计

### 模块划分

{format_modules_for_plan(architecture.get('modules', []))}

### 数据模型

{format_data_models_for_plan(architecture.get('data_models', []))}

### API设计

{format_apis_for_plan(architecture.get('apis', []))}

## 核心需求

{extract_core_requirements(spec)}

## 技术要点

{extract_technical_points(spec, architecture, tech_stack)}
"""

    return draft


def deploy_recommended_skills(recommendation_data):
    """
    部署推荐的Skills到项目
    """

    highly_recommended = [
        skill for skill in recommendation_data.get("found_skills", [])
        if skill["score"] >= 0.8
    ]

    print(f"\n📦 正在部署 {len(highly_recommended)} 个Skills...")

    for skill in highly_recommended:
        skill_name = skill["name"]
        skill_path = skill["path"]
        target_path = f".claude/skills/{skill_name}"

        # 检查是否已存在
        if os.path.exists(target_path):
            print(f"  ⏭️  {skill_name} 已存在，跳过")
            continue

        # 复制到项目
        try:
            shutil.copytree(skill_path, target_path)
            print(f"  ✅ 已部署: {skill_name}")
        except Exception as e:
            print(f"  ❌ 部署失败 {skill_name}: {e}")

    print("\n✅ Skills部署完成")
```

### Phase 6: 实施计划

```python
def create_implementation_plan(spec, architecture, tech_stack):
    """
    生成详细的实施计划

    ⚠️ 重要: 必须使用 templates/plan_template.md 作为模板

    模板路径: E:\skills\skills_packages\planning\plan\templates\plan_template.md

    关键要求:
    1. 使用模板的完整结构（Why/What/How）
    2. "架构约束检查"章节必须完整填写:
       - 通用约束（代码质量、文档、安全、性能）
       - 项目特定约束（根据技术栈和 agent-constitution）
       - 特殊约束（DDD/提示词解耦/前端/API/测试等）
    3. 所有约束项必须以 Checklist 形式呈现
    4. 在实施前必须完成约束检查
    """

    print("📋 Phase 6: 生成实施计划")

    # 6.1 任务分解
    tasks = decompose_into_tasks(spec, architecture)

    # 6.2 任务排序（考虑依赖关系）
    sorted_tasks = topological_sort(tasks)

    # 6.3 估算工作量
    for task in sorted_tasks:
        task["estimated_time"] = estimate_task_time(task)

    # 6.4 识别风险点
    risks = identify_implementation_risks(sorted_tasks, tech_stack)

    # 6.5 生成plan.md
    # ⚠️ 重要: 使用 templates/plan_template.md 模板
    # 模板位置: E:\skills\skills_packages\planning\plan\templates\plan_template.md
    #
    # 关键章节:
    # - "架构约束检查" 章节必须包含且完整填写
    # - 根据项目的 agent-constitution 或技术栈填写项目特定约束
    # - 通用约束（代码质量、文档规范、安全规范、性能规范）必须验证
    # - 特殊约束需根据功能类型添加（DDD/提示词解耦/前端/API/测试等）
    plan = f"""# {feature_name} - 实施计划

## 实施概述

**功能**: {spec['summary']}
**技术栈**: {format_tech_stack(tech_stack)}
**预计工期**: {sum_estimated_time(sorted_tasks)}

## 实施阶段

{generate_implementation_phases(sorted_tasks)}

## 详细任务清单

{generate_task_checklist(sorted_tasks)}

## 技术风险

{format_risks(risks)}

## 验收标准

{extract_success_criteria_from_spec(spec)}

## 参考资料

- Spec文档: [spec.md](spec.md)
- 技术决策: [decisions.md](decisions.md)
- 调研记录: [research.md](research.md)
- 参考项目: [reference/](reference/)
- 验证Demo: [test/](test/)
"""

    write_file(f"{feature_dir}/plan.md", plan)

    return plan
```

### Phase 7: Plan质量验证

```bash
# 自动调用plan-checklist验证plan质量
echo "📝 正在验证plan质量..."

# 调用plan-checklist skill
/plan-checklist "$feature_dir/plan.md"

# 如果验证失败，返回修改
if [ $? -ne 0 ]; then
    echo "❌ Plan质量验证未通过，请修改后继续"
    exit 1
fi

echo "✅ Plan质量验证通过"
```

### Phase 8: 完成与交付

```python
def finalize_plan(feature_dir):
    """
    完成plan并准备交付
    """

    print("✅ Plan完成，准备交付")

    # 8.1 生成索引文档
    index = generate_feature_index(feature_dir)
    write_file(f"{feature_dir}/README.md", index)

    # 8.2 Git commit
    git_commit_plan(feature_dir)

    # 8.3 显示总结
    display_plan_summary(feature_dir)

    # 8.4 询问下一步
    next_step = ask_user_choice(
        "Plan已完成，选择下一步操作",
        [
            {"label": "开始实施", "description": "创建worktree开始开发"},
            {"label": "审查plan", "description": "先审查plan再决定"},
            {"label": "调整plan", "description": "需要修改plan"}
        ]
    )

    if next_step == 0:  # 开始实施
        return "start_implementation"
    elif next_step == 1:  # 审查
        return "review_plan"
    else:  # 调整
        return "refine_plan"
```

## 输出示例

### 明确模式输出

```
🚀 启动Plan: 规则库管理功能

📋 Phase 0: 需求确认
  ✅ 模式: 明确模式（需求已明确）
  ✅ 功能目录: docs/features/005-rule-library-management

📝 Phase 1: 需求分析
  ✅ 生成spec.md
  ✅ Spec质量验证通过

⏭️  Phase 2-3: 跳过（明确模式）

🎯 Phase 4: 技术选型
  ✅ 推荐技术栈:
     - 前端: React + Ant Design
     - 后端: FastAPI + SQLAlchemy
     - 数据库: PostgreSQL

🏗️  Phase 5: 架构设计
  ✅ 模块划分: 4个模块
  ✅ 数据模型: 3个表
  ✅ API设计: 12个端点
  ✅ 组件设计: 8个组件
  ✅ 架构图已生成

🔍 Phase 5.5: Skills搜索与推荐 ⭐
  🔧 调用skill-finder搜索...
  🧪 测试Skills可用性...
  📊 生成推荐报告...
  ✅ 找到12个Skills
     - 强烈推荐: 3个 ⭐⭐⭐
     - 推荐: 5个 ⭐⭐
     - 可选: 4个 ⭐
  📦 已部署3个强烈推荐的Skills

📋 Phase 6: 实施计划
  ✅ 任务分解: 15个任务
  ✅ 预计工期: 3-4天
  ✅ 风险识别: 2个中等风险
  ✅ plan.md已生成

✔️  Phase 7: Plan质量验证
  ✅ Plan质量验证通过

✅ Plan完成！

📂 产出文档:
  - docs/features/005-rule-library-management/
    ├── README.md (功能索引)
    ├── spec.md (功能规格)
    ├── decisions.md (技术决策 + 架构设计)
    └── plan.md (实施计划)

🚀 下一步: 开始实施
```

### 探索模式输出

```
🚀 启动Plan: 智能推荐系统 (探索模式)

📋 Phase 0: 需求确认
  ✅ 模式: 探索模式（需要调研）
  ✅ 功能目录: docs/features/006-smart-recommendation

📝 Phase 1: 交互式需求分析
  💬 请描述核心需求...
  💬 用户价值是什么...
  💬 具体使用场景...
  ✅ 初步spec已生成
  ✅ Spec质量验证通过

🔍 Phase 2: 技术调研
  🌐 Web搜索: "推荐系统 实现方案"
     - 找到5篇技术文章
  🐙 GitHub搜索: "recommendation system"
     - 找到10个开源项目

  📊 项目对比:
     1. ⭐ Surprise (6.2k stars) - Python推荐系统库
     2. ⭐ LightFM (4.5k stars) - 混合推荐模型
     3. ⭐ RecBole (2.8k stars) - 推荐系统框架

  💬 选择要研究的项目: Surprise, LightFM
  📥 正在克隆项目...
  ✅ 已克隆并分析 Surprise
  ✅ 已克隆并分析 LightFM

  📊 技术方案对比:
     方案A: 基于Surprise库 (协同过滤)
     方案B: 基于LightFM (混合推荐)
     方案C: 自研简单推荐算法

  🎯 推荐: 方案A (Surprise库)

🔬 Phase 3: 最小化验证
  ✅ 创建验证demo: test/minimal-demo
  📖 Demo说明: test/minimal-demo/README.md
  🚀 运行demo...

  💬 验证结果: demo运行成功，推荐效果符合预期

  ✅ 验证通过，方案可行！

🎯 Phase 4: 确认技术选型
  ✅ 最终选型: Surprise库 + FastAPI
  ✅ 技术决策文档已生成

🏗️  Phase 5: 架构设计
  ✅ 模块划分: 推荐引擎、数据处理、API层
  ✅ 数据模型: 用户行为表、推荐结果表
  ✅ API设计: 6个端点

🔍 Phase 5.5: Skills搜索与推荐 ⭐
  🔧 调用skill-finder搜索...
  🧪 测试Skills可用性...
  📊 生成推荐报告...
  ✅ 找到8个Skills
     - 强烈推荐: 2个 ⭐⭐⭐
     - 推荐: 3个 ⭐⭐
     - 可选: 3个 ⭐
  📦 已部署2个强烈推荐的Skills

📋 Phase 6: 实施计划
  ✅ plan.md已生成

✔️  Phase 7: Plan验证通过

✅ Plan完成！

📂 产出文档:
  - docs/features/006-smart-recommendation/
    ├── README.md
    ├── spec.md
    ├── research.md (详细调研记录)
    ├── decisions.md (技术决策 + 架构)
    ├── plan.md
    ├── reference/
    │   ├── Surprise/
    │   └── LightFM/
    └── test/
        └── minimal-demo/

🎉 探索过程中获得的知识已归档！
```

## 与其他Skill的关系

- **调用**: plan/tools/下的工具skill
  - web-research
  - github-search
  - clone-reference
  - minimal-demo
  - tech-comparison
  - skill-finder ⭐
- **调用**: spec-checklist (验证spec)
- **调用**: plan-checklist (验证plan)
- **被调用**: 初始化skill（新项目构建）
- **后续**: using-git-worktrees（创建工作分支）
- **后续**: developer（开始实施）

---

**版本**: 1.0
**最后更新**: 2026-01-20
**维护者**: Planning Team
