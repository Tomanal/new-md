---
name: github-search
description: GitHub项目搜索工具 - 搜索和分析开源项目，评估项目质量
category: Plan Tools
tags: [github, search, opensource, planning, research]
parent_skill: plan
---

# GitHub Search - GitHub项目搜索工具

## 概述

在Plan过程中搜索GitHub开源项目，分析项目质量和适用性，为技术选型提供参考。

## 用途

- 搜索相关开源项目
- 评估项目质量（star数、活跃度、文档质量）
- 分析项目架构和技术栈
- 找到可参考的实现方案
- 发现潜在的依赖库

## 使用方式

```bash
# 基础搜索
/github-search "React state management"

# 指定语言
/github-search "recommendation system" --language python

# 限定star数
/github-search "contract review" --min-stars 100

# 组合条件
/github-search "fastapi async" --language python --min-stars 50 --limit 10
```

## 参数

| 参数 | 类型 | 必需 | 默认值 | 说明 |
|------|------|------|--------|------|
| query | string | 是 | - | 搜索关键词 |
| language | string | 否 | - | 编程语言过滤 |
| min-stars | integer | 否 | 0 | 最小star数 |
| limit | integer | 否 | 10 | 结果数量限制 |
| sort | string | 否 | stars | 排序方式: stars/updated/created |

## 工作流程

1. 构建GitHub搜索查询
2. 使用GitHub API搜索仓库
3. 获取仓库详细信息
4. 评估项目质量
5. 分析技术栈
6. 生成markdown报告
7. 追加到feature/research.md

## 实现逻辑

```python
def github_search(query, language=None, min_stars=0, limit=10, sort="stars"):
    """
    搜索GitHub项目

    Args:
        query: 搜索关键词
        language: 编程语言
        min_stars: 最小star数
        limit: 结果数量
        sort: 排序方式

    Returns:
        格式化的搜索结果
    """

    print(f"🔍 搜索GitHub: {query}")

    # 构建搜索查询
    search_query = query

    if language:
        search_query += f" language:{language}"

    if min_stars > 0:
        search_query += f" stars:>={min_stars}"

    print(f"📋 搜索条件: {search_query}")

    # 使用GitHub API搜索
    # 注意: 实际使用时需要GitHub token避免rate limit
    repos = search_github_repos(
        query=search_query,
        sort=sort,
        limit=limit
    )

    # 评估和分析每个项目
    analyzed_repos = []

    for i, repo in enumerate(repos, 1):
        analysis = {
            "rank": i,
            "name": repo.full_name,
            "url": repo.html_url,
            "description": repo.description or "无描述",
            "stars": repo.stargazers_count,
            "forks": repo.forks_count,
            "language": repo.language,
            "last_updated": repo.updated_at,
            "license": repo.license.name if repo.license else "无License",
            "topics": repo.topics[:5] if repo.topics else [],

            # 质量评分
            "quality_score": calculate_quality_score(repo),

            # 活跃度评估
            "activity_level": assess_activity_level(repo),

            # 文档质量
            "has_readme": repo.has_readme,
            "has_wiki": repo.has_wiki,
            "has_docs": check_documentation(repo),

            # 技术栈分析
            "tech_stack": analyze_tech_stack(repo)
        }

        analyzed_repos.append(analysis)

        print(f"  ✅ [{i}/{limit}] {repo.full_name} (⭐{repo.stargazers_count})")

    # 生成markdown报告
    markdown = generate_github_search_markdown(query, analyzed_repos)

    # 保存到research.md
    feature_dir = get_current_feature_dir()
    research_file = f"{feature_dir}/research.md"

    append_to_file(research_file, "\n\n" + markdown)

    print(f"✅ GitHub搜索结果已保存到: {research_file}")

    return markdown


def calculate_quality_score(repo):
    """
    计算项目质量评分 (0-100)

    评分维度:
    - Star数 (0-30分)
    - Fork数 (0-20分)
    - 最近更新时间 (0-20分)
    - 文档完整性 (0-15分)
    - Issue处理情况 (0-15分)
    """

    score = 0

    # 1. Star数评分 (0-30分)
    if repo.stargazers_count >= 10000:
        score += 30
    elif repo.stargazers_count >= 1000:
        score += 25
    elif repo.stargazers_count >= 100:
        score += 20
    elif repo.stargazers_count >= 10:
        score += 10
    else:
        score += 5

    # 2. Fork数评分 (0-20分)
    fork_ratio = repo.forks_count / max(repo.stargazers_count, 1)
    if fork_ratio >= 0.2:
        score += 20
    elif fork_ratio >= 0.1:
        score += 15
    elif fork_ratio >= 0.05:
        score += 10
    else:
        score += 5

    # 3. 活跃度评分 (0-20分)
    days_since_update = (datetime.now() - repo.updated_at).days

    if days_since_update <= 7:
        score += 20
    elif days_since_update <= 30:
        score += 15
    elif days_since_update <= 90:
        score += 10
    elif days_since_update <= 365:
        score += 5
    else:
        score += 0

    # 4. 文档评分 (0-15分)
    doc_score = 0
    if repo.has_readme:
        doc_score += 5
    if repo.has_wiki:
        doc_score += 5
    if check_documentation(repo):
        doc_score += 5
    score += doc_score

    # 5. Issue处理评分 (0-15分)
    if repo.open_issues_count == 0:
        score += 15
    else:
        issue_ratio = repo.open_issues_count / max(repo.stargazers_count, 1)
        if issue_ratio < 0.05:
            score += 12
        elif issue_ratio < 0.1:
            score += 8
        else:
            score += 4

    return min(score, 100)


def assess_activity_level(repo):
    """
    评估项目活跃度

    Returns:
        "🔥 非常活跃" | "✅ 活跃" | "⚠️ 一般" | "❌ 不活跃"
    """

    days_since_update = (datetime.now() - repo.updated_at).days

    if days_since_update <= 7:
        return "🔥 非常活跃"
    elif days_since_update <= 30:
        return "✅ 活跃"
    elif days_since_update <= 180:
        return "⚠️ 一般"
    else:
        return "❌ 不活跃"


def check_documentation(repo):
    """
    检查项目是否有专门的文档目录

    常见文档目录: docs/, documentation/, doc/
    """

    # 通过GitHub API检查目录
    try:
        contents = repo.get_contents("")
        for content in contents:
            if content.type == "dir" and content.name.lower() in ["docs", "doc", "documentation"]:
                return True
    except:
        pass

    return False


def analyze_tech_stack(repo):
    """
    分析项目技术栈

    基于:
    - 主要编程语言
    - package.json / requirements.txt / go.mod等
    - README中提到的技术
    """

    tech_stack = {
        "primary_language": repo.language,
        "frameworks": [],
        "databases": [],
        "tools": []
    }

    # 根据语言推断常用框架
    if repo.language == "Python":
        # 检查是否有requirements.txt
        if check_file_exists(repo, "requirements.txt"):
            deps = get_file_content(repo, "requirements.txt")
            if "fastapi" in deps.lower():
                tech_stack["frameworks"].append("FastAPI")
            if "django" in deps.lower():
                tech_stack["frameworks"].append("Django")
            if "flask" in deps.lower():
                tech_stack["frameworks"].append("Flask")

    elif repo.language == "JavaScript" or repo.language == "TypeScript":
        # 检查package.json
        if check_file_exists(repo, "package.json"):
            package_json = get_file_content(repo, "package.json")
            if "react" in package_json.lower():
                tech_stack["frameworks"].append("React")
            if "vue" in package_json.lower():
                tech_stack["frameworks"].append("Vue")
            if "next" in package_json.lower():
                tech_stack["frameworks"].append("Next.js")

    return tech_stack


def generate_github_search_markdown(query, repos):
    """生成markdown格式的GitHub搜索结果"""

    md = f"### GitHub搜索: {query}\n\n"
    md += f"**搜索时间**: {datetime.now().strftime('%Y-%m-%d %H:%M')}\n"
    md += f"**结果数量**: {len(repos)}\n\n"

    for repo in repos:
        md += f"#### {repo['rank']}. [{repo['name']}]({repo['url']})\n\n"

        # 基本信息
        md += f"**描述**: {repo['description']}\n\n"

        # 统计数据
        md += f"**统计**: ⭐{repo['stars']} | 🍴{repo['forks']} | "
        md += f"📝{repo['language']} | 📅{repo['last_updated'][:10]}\n\n"

        # 质量评分
        score = repo['quality_score']
        score_bar = "█" * (score // 10) + "░" * (10 - score // 10)
        md += f"**质量评分**: {score}/100 {score_bar}\n\n"

        # 活跃度
        md += f"**活跃度**: {repo['activity_level']}\n\n"

        # 文档
        docs = []
        if repo['has_readme']:
            docs.append("README")
        if repo['has_wiki']:
            docs.append("Wiki")
        if repo['has_docs']:
            docs.append("Docs")
        md += f"**文档**: {', '.join(docs) if docs else '无'}\n\n"

        # License
        md += f"**License**: {repo['license']}\n\n"

        # Topics
        if repo['topics']:
            md += f"**Topics**: {', '.join(repo['topics'])}\n\n"

        # 技术栈
        if repo['tech_stack']['frameworks']:
            md += f"**框架**: {', '.join(repo['tech_stack']['frameworks'])}\n\n"

        md += "---\n\n"

    return md


def search_github_repos(query, sort="stars", limit=10):
    """
    使用GitHub API搜索仓库

    注意: 需要设置GITHUB_TOKEN环境变量
    """

    import requests
    import os

    token = os.getenv("GITHUB_TOKEN")

    headers = {}
    if token:
        headers["Authorization"] = f"token {token}"

    url = "https://api.github.com/search/repositories"

    params = {
        "q": query,
        "sort": sort,
        "order": "desc",
        "per_page": limit
    }

    response = requests.get(url, headers=headers, params=params)

    if response.status_code == 200:
        data = response.json()
        return data["items"]
    elif response.status_code == 403:
        print("⚠️ GitHub API rate limit exceeded. 请设置GITHUB_TOKEN环境变量")
        return []
    else:
        print(f"❌ GitHub API错误: {response.status_code}")
        return []
```

## 输出示例

```markdown
### GitHub搜索: React state management

**搜索时间**: 2024-01-20 15:30
**结果数量**: 10

#### 1. [pmndrs/zustand](https://github.com/pmndrs/zustand)

**描述**: 🐻 Bear necessities for state management in React

**统计**: ⭐38,500 | 🍴1,200 | 📝TypeScript | 📅2024-01-18

**质量评分**: 95/100 █████████░

**活跃度**: 🔥 非常活跃

**文档**: README, Wiki, Docs

**License**: MIT

**Topics**: react, state-management, hooks, zustand, typescript

**框架**: React, TypeScript

---

#### 2. [pmndrs/jotai](https://github.com/pmndrs/jotai)

**描述**: 👻 Primitive and flexible state management for React

**统计**: ⭐15,800 | 🍴480 | 📝TypeScript | 📅2024-01-17

**质量评分**: 92/100 █████████░

**活跃度**: 🔥 非常活跃

**文档**: README, Docs

**License**: MIT

**Topics**: react, state, atoms, hooks, jotai

**框架**: React, TypeScript

---
```

## 最佳实践

### 1. 搜索策略

**组合关键词**:
```bash
# 不够精确
/github-search "state management"

# 更精确
/github-search "react state management zustand"
```

**使用语言过滤**:
```bash
# 限定Python项目
/github-search "recommendation engine" --language python
```

**设定star门槛**:
```bash
# 只看成熟项目
/github-search "contract parser" --min-stars 100
```

### 2. 评估标准

**优质项目特征**:
- ⭐ Star数 > 1000（成熟项目）
- 🔥 最近7天内有更新（活跃维护）
- 📚 完整文档（README + Wiki/Docs）
- 📄 明确License（MIT/Apache 2.0）
- 🔧 活跃的Issue处理

**警告信号**:
- ❌ 6个月以上未更新
- ❌ 无文档或文档过时
- ❌ 大量未处理Issue
- ❌ 无License或限制性License

### 3. 技术栈分析

关注项目使用的技术是否与当前项目匹配:
- 编程语言版本
- 框架版本
- 依赖库兼容性
- 部署方式

## 与其他工具配合

### 1. 配合 web-research

```bash
# 先web搜索了解概念
/web-research "React状态管理 最佳实践"

# 再GitHub搜索具体项目
/github-search "react state management" --min-stars 1000
```

### 2. 配合 clone-reference

```bash
# 搜索找到优质项目
/github-search "fastapi async tasks"

# 克隆最佳项目进行深入分析
/clone-reference https://github.com/xxx/xxx
```

### 3. 配合 tech-comparison

```bash
# 搜索多个方案
/github-search "zustand"
/github-search "jotai"
/github-search "recoil"

# 对比分析
/tech-comparison --solutions "Zustand,Jotai,Recoil" --criteria "易用性,性能,生态"
```

## 注意事项

### 1. API Rate Limit

GitHub API有请求限制:
- **未认证**: 60次/小时
- **已认证**: 5000次/小时

**设置Token**:
```bash
export GITHUB_TOKEN=your_github_token
```

### 2. 项目评估

不要只看star数:
- 检查最近的commit活动
- 查看Issue处理情况
- 阅读README了解使用复杂度
- 查看License是否适合商业使用

### 3. 技术适配性

找到项目后需要评估:
- 技术栈是否匹配
- 学习成本
- 集成难度
- 社区支持

---

**用于**: Plan探索模式（GitHub搜索阶段）
**输出**: 追加到当前feature的research.md
**可被其他skills调用**: 是
**需要**: GITHUB_TOKEN环境变量（可选，避免rate limit）
**版本**: 1.0
**最后更新**: 2026-01-20
