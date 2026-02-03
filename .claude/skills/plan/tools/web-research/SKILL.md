---
name: web-research
description: 网络调研工具 - 搜索技术方案、最佳实践、教程文档
category: Plan Tools
tags: [research, web, search, planning]
parent_skill: plan
---

# Web Research - 网络调研工具

## 概述

在Plan过程中进行网络调研，搜索和研究技术方案。

## 用途

- 搜索技术实现方案
- 查找最佳实践和教程
- 对比不同技术的优劣
- 收集学习资源

## 使用方式

```bash
# 标准调用
/web-research "React状态管理 最佳实践"

# 指定搜索数量
/web-research "FastAPI异步任务" --limit 10

# 限定特定域名
/web-research "Vue3组合式API" --domains "vuejs.org,github.com"
```

## 参数

| 参数 | 类型 | 必需 | 默认值 | 说明 |
|------|------|------|--------|------|
| query | string | 是 | - | 搜索查询关键词 |
| limit | integer | 否 | 5 | 结果数量限制 |
| domains | string | 否 | - | 限定域名（逗号分隔） |

## 工作流程

1. 接收搜索查询
2. 使用WebSearch工具搜索
3. 过滤和排序结果
4. 提取关键信息
5. 格式化为markdown
6. 追加到feature/research.md

## 实现逻辑

```python
def web_research(query, limit=5, domains=None):
    """
    执行网络调研

    Args:
        query: 搜索查询
        limit: 结果数量限制
        domains: 限定域名（可选）

    Returns:
        格式化的调研结果
    """

    print(f"🔍 正在搜索: {query}")

    # 使用WebSearch工具
    if domains:
        allowed_domains = domains.split(',')
        results = WebSearch(query, allowed_domains=allowed_domains)
    else:
        results = WebSearch(query)

    # 提取和格式化
    formatted_results = []

    for i, result in enumerate(results[:limit], 1):
        formatted = {
            "rank": i,
            "title": result.title,
            "url": result.url,
            "summary": result.snippet,
            "relevance": assess_relevance(result, query)
        }
        formatted_results.append(formatted)

    # 生成markdown
    markdown = generate_research_markdown(query, formatted_results)

    # 追加到research.md
    feature_dir = get_current_feature_dir()
    research_file = f"{feature_dir}/research.md"

    append_to_file(research_file, "\n\n" + markdown)

    print(f"✅ 调研结果已保存到: {research_file}")

    return markdown


def assess_relevance(result, query):
    """
    评估结果相关性（1-5分）

    基于:
    - 标题中是否包含关键词
    - 摘要中是否包含关键词
    - 来源权威性
    """

    score = 0

    # 提取查询关键词
    keywords = query.lower().split()

    # 标题匹配
    title_lower = result.title.lower()
    title_matches = sum(1 for kw in keywords if kw in title_lower)

    if title_matches >= len(keywords):
        score += 3
    elif title_matches > 0:
        score += 2

    # 摘要匹配
    snippet_lower = result.snippet.lower()
    snippet_matches = sum(1 for kw in keywords if kw in snippet_lower)

    if snippet_matches > 0:
        score += 1

    # 权威来源加分
    authoritative_domains = [
        'github.com', 'stackoverflow.com', 'medium.com',
        'dev.to', 'docs.', 'official'
    ]

    if any(domain in result.url for domain in authoritative_domains):
        score += 1

    return min(score, 5)


def generate_research_markdown(query, results):
    """生成markdown格式的调研结果"""

    md = f"### 调研: {query}\n\n"
    md += f"**搜索时间**: {datetime.now().strftime('%Y-%m-%d %H:%M')}\n\n"

    for result in results:
        md += f"#### {result['rank']}. [{result['title']}]({result['url']})\n\n"
        md += f"{result['summary']}\n\n"
        md += f"**相关性**: {'⭐' * result['relevance']}\n\n"
        md += "---\n\n"

    return md
```

## 输出示例

```markdown
### 调研: React状态管理 最佳实践

**搜索时间**: 2024-01-20 14:30

#### 1. [React State Management in 2024 - Complete Guide](https://example.com/article1)

介绍了2024年React状态管理的最佳实践，详细对比了Redux、Zustand、Jotai、Recoil等方案。文章分析了各方案的适用场景、性能对比和学习曲线...

**相关性**: ⭐⭐⭐⭐⭐

---

#### 2. [When to use Context vs Redux](https://dev.to/article2)

深入分析了React Context和Redux的使用场景，给出了明确的选择建议。对于中小型应用推荐使用Context，大型复杂应用推荐Redux...

**相关性**: ⭐⭐⭐⭐

---

#### 3. [Zustand - A Minimal State Management Solution](https://github.com/pmndrs/zustand)

Zustand的官方GitHub仓库，展示了一个极简的状态管理方案。API设计非常简洁，适合快速开发和原型验证...

**相关性**: ⭐⭐⭐⭐

---
```

## 最佳实践

1. **搜索关键词准确**: 使用具体的技术名称和场景描述
2. **限定结果数量**: 通常5-10个结果足够
3. **限定权威域名**: 可以限定GitHub、官方文档等
4. **记录搜索时间**: 技术文章有时效性
5. **标注相关性**: 帮助快速筛选有价值的内容

## 与其他工具配合

- 配合 **github-search**: 先web-research了解方案，再github-search找具体项目
- 配合 **tech-comparison**: 基于调研结果进行系统化对比
- 配合 **minimal-demo**: 根据调研结果创建验证demo

## 注意事项

- 网络搜索结果需要人工审核和筛选
- 注意技术文章的发布时间和版本
- 优先参考官方文档和权威来源
- 对于过时的技术方案要谨慎

---

**用于**: Plan探索模式（调研阶段）
**输出**: 追加到当前feature的research.md
**可被其他skills调用**: 是
**版本**: 1.0
**最后更新**: 2026-01-20
