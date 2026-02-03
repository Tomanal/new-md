---
name: tech-comparison
description: 技术方案对比工具 - 多维度评分对比多个技术方案
category: Plan Tools
tags: [comparison, evaluation, decision, planning]
parent_skill: plan
---

# Tech Comparison - 技术方案对比工具

## 概述

对多个技术方案进行系统化、多维度对比评分,生成对比表格和推荐方案,辅助技术选型决策。

## 用途

- 对比多个技术方案
- 多维度评分分析
- 生成对比表格
- 推荐最佳方案
- 记录决策依据

## 使用方式

```bash
# 基础对比
/tech-comparison --solutions "Zustand,Jotai,Recoil"

# 指定对比维度
/tech-comparison --solutions "FastAPI,Django,Flask" --criteria "性能,易用性,生态,学习成本"

# 指定权重
/tech-comparison --solutions "PostgreSQL,MongoDB,MySQL" --criteria "性能,可靠性,扩展性" --weights "0.4,0.4,0.2"

# 交互式对比（推荐）
/tech-comparison
```

## 参数

| 参数 | 类型 | 必需 | 默认值 | 说明 |
|------|------|------|--------|------|
| solutions | string | 是 | - | 待对比方案（逗号分隔） |
| criteria | string | 否 | 默认维度 | 对比维度（逗号分隔） |
| weights | string | 否 | 均等权重 | 维度权重（逗号分隔，总和应为1） |

## 默认对比维度

### 通用维度（适用所有技术）

1. **易用性** (Ease of Use)
   - API设计友好度
   - 学习曲线平缓度
   - 文档完整性

2. **性能** (Performance)
   - 运行效率
   - 资源占用
   - 扩展性

3. **生态** (Ecosystem)
   - 社区活跃度
   - 第三方库丰富度
   - 工具支持

4. **成熟度** (Maturity)
   - 版本稳定性
   - 生产验证
   - Bug修复速度

5. **学习成本** (Learning Cost)
   - 上手时间
   - 团队培训成本
   - 示例丰富度

6. **维护性** (Maintainability)
   - 代码可维护性
   - 长期支持
   - 升级平滑度

## 工作流程

1. 确定对比方案
2. 选择对比维度
3. 设定维度权重
4. 逐个方案评分
5. 计算加权总分
6. 生成对比表格
7. 推荐最佳方案
8. 记录到decisions.md

## 实现逻辑

```python
def tech_comparison(solutions, criteria=None, weights=None):
    """
    技术方案对比

    Args:
        solutions: 待对比方案列表（逗号分隔）
        criteria: 对比维度（可选）
        weights: 维度权重（可选）

    Returns:
        对比结果和推荐方案
    """

    print("🔍 技术方案对比工具\n")

    # 1. 解析输入
    solution_list = [s.strip() for s in solutions.split(',')]

    print(f"📋 对比方案: {', '.join(solution_list)}\n")

    # 2. 确定对比维度
    if not criteria:
        criteria = get_default_criteria()
        print("使用默认对比维度:")
    else:
        criteria = [c.strip() for c in criteria.split(',')]
        print("使用自定义对比维度:")

    for i, criterion in enumerate(criteria, 1):
        print(f"  {i}. {criterion}")

    print()

    # 3. 确定权重
    if not weights:
        # 均等权重
        weights = [1.0 / len(criteria)] * len(criteria)
    else:
        weights = [float(w.strip()) for w in weights.split(',')]

        # 验证权重总和
        if abs(sum(weights) - 1.0) > 0.01:
            print("⚠️ 权重总和不为1，自动归一化")
            total = sum(weights)
            weights = [w / total for w in weights]

    print("📊 维度权重:")
    for criterion, weight in zip(criteria, weights):
        print(f"  {criterion}: {weight:.2%}")

    print("\n" + "=" * 60 + "\n")

    # 4. 收集评分
    scores = {}

    for solution in solution_list:
        print(f"📝 评分: {solution}\n")

        solution_scores = {}

        for criterion in criteria:
            # 交互式评分或自动评分
            score = get_criterion_score(solution, criterion)
            solution_scores[criterion] = score

            print(f"  {criterion}: {score}/10")

        scores[solution] = solution_scores
        print()

    # 5. 计算加权总分
    weighted_scores = {}

    for solution, solution_scores in scores.items():
        total_score = sum(
            solution_scores[criterion] * weight
            for criterion, weight in zip(criteria, weights)
        )
        weighted_scores[solution] = total_score

    # 6. 生成对比表格
    comparison_table = generate_comparison_table(
        solutions=solution_list,
        criteria=criteria,
        weights=weights,
        scores=scores,
        weighted_scores=weighted_scores
    )

    print(comparison_table)

    # 7. 推荐方案
    recommendation = recommend_solution(
        solutions=solution_list,
        criteria=criteria,
        scores=scores,
        weighted_scores=weighted_scores
    )

    print(recommendation)

    # 8. 保存到decisions.md
    feature_dir = get_current_feature_dir()
    decisions_file = f"{feature_dir}/decisions.md"

    decision_entry = generate_decision_entry(
        solutions=solution_list,
        criteria=criteria,
        weights=weights,
        scores=scores,
        weighted_scores=weighted_scores,
        recommendation=recommendation
    )

    append_to_file(decisions_file, "\n\n" + decision_entry)

    print(f"\n✅ 对比结果已保存到: {decisions_file}")

    return {
        "scores": scores,
        "weighted_scores": weighted_scores,
        "recommendation": recommendation
    }


def get_default_criteria():
    """获取默认对比维度"""

    return [
        "易用性",      # Ease of Use
        "性能",        # Performance
        "生态",        # Ecosystem
        "成熟度",      # Maturity
        "学习成本",    # Learning Cost
        "维护性"       # Maintainability
    ]


def get_criterion_score(solution, criterion):
    """
    获取某个方案在某个维度的评分

    可以是:
    1. 交互式输入
    2. 基于调研数据自动评分
    3. 基于AI分析评分
    """

    # 方式1: 交互式输入
    if is_interactive_mode():
        while True:
            try:
                score_input = input(f"  {criterion} (0-10): ")
                score = float(score_input)

                if 0 <= score <= 10:
                    return score
                else:
                    print("  ⚠️ 评分必须在0-10之间")

            except ValueError:
                print("  ⚠️ 请输入有效数字")

    # 方式2: 自动评分（基于调研数据）
    else:
        return auto_score(solution, criterion)


def auto_score(solution, criterion):
    """
    基于调研数据自动评分

    可以从以下来源获取信息:
    - research.md中的调研记录
    - GitHub搜索结果
    - 克隆的参考项目
    - 网络搜索结果
    """

    # 这里是示例实现
    # 实际应该基于真实数据评分

    feature_dir = get_current_feature_dir()
    research_file = f"{feature_dir}/research.md"

    if not os.path.exists(research_file):
        # 无调研数据，返回中等分数
        return 5.0

    # 读取调研数据
    with open(research_file, 'r', encoding='utf-8') as f:
        research_content = f.read().lower()

    # 基于关键词出现频率评分（简单示例）
    solution_lower = solution.lower()

    # 计算方案在研究文档中的提及频率
    mention_count = research_content.count(solution_lower)

    # 根据维度查找相关关键词
    criterion_keywords = get_criterion_keywords(criterion)

    # 计算维度关键词出现频率
    criterion_score = 0
    for keyword in criterion_keywords:
        if keyword in research_content:
            criterion_score += 1

    # 综合评分（这是简化示例）
    base_score = min(mention_count * 0.5, 5)  # 基于提及次数
    keyword_score = min(criterion_score, 5)    # 基于关键词匹配

    total_score = (base_score + keyword_score) / 2

    return round(total_score, 1)


def get_criterion_keywords(criterion):
    """
    获取维度相关关键词

    用于从调研文档中评估各维度得分
    """

    keyword_map = {
        "易用性": ["简单", "易用", "友好", "easy", "simple", "user-friendly"],
        "性能": ["快速", "高效", "性能", "fast", "performance", "efficient"],
        "生态": ["社区", "插件", "工具", "ecosystem", "community", "plugins"],
        "成熟度": ["稳定", "成熟", "生产", "stable", "mature", "production"],
        "学习成本": ["简单", "容易", "学习", "learn", "easy to learn", "tutorial"],
        "维护性": ["维护", "更新", "支持", "maintain", "support", "update"]
    }

    return keyword_map.get(criterion, [])


def generate_comparison_table(solutions, criteria, weights, scores, weighted_scores):
    """生成对比表格"""

    table = "\n📊 技术方案对比表\n\n"

    # 表头
    table += "| 方案 | "
    for criterion in criteria:
        table += f"{criterion} | "
    table += "加权总分 |\n"

    # 分隔线
    table += "|" + "---|" * (len(criteria) + 2) + "\n"

    # 权重行
    table += "| **权重** | "
    for weight in weights:
        table += f"{weight:.1%} | "
    table += "- |\n"

    # 各方案评分
    for solution in solutions:
        table += f"| **{solution}** | "

        for criterion in criteria:
            score = scores[solution][criterion]
            table += f"{score:.1f} | "

        total = weighted_scores[solution]
        table += f"**{total:.2f}** |\n"

    return table


def recommend_solution(solutions, criteria, scores, weighted_scores):
    """推荐最佳方案"""

    # 找出总分最高的方案
    best_solution = max(weighted_scores, key=weighted_scores.get)
    best_score = weighted_scores[best_solution]

    recommendation = f"\n🏆 推荐方案: {best_solution}\n\n"
    recommendation += f"**综合评分**: {best_score:.2f}/10\n\n"

    # 分析优势
    recommendation += "**优势**:\n"

    solution_scores = scores[best_solution]
    top_criteria = sorted(
        solution_scores.items(),
        key=lambda x: x[1],
        reverse=True
    )[:3]

    for criterion, score in top_criteria:
        if score >= 7:
            recommendation += f"- {criterion}: {score:.1f}/10 ✅\n"

    recommendation += "\n"

    # 分析劣势
    weak_criteria = [
        (criterion, score)
        for criterion, score in solution_scores.items()
        if score < 6
    ]

    if weak_criteria:
        recommendation += "**需要注意**:\n"
        for criterion, score in weak_criteria:
            recommendation += f"- {criterion}: {score:.1f}/10 ⚠️\n"

        recommendation += "\n"

    # 对比其他方案
    other_solutions = [s for s in solutions if s != best_solution]

    if len(other_solutions) > 0:
        recommendation += "**与其他方案对比**:\n\n"

        for other_solution in other_solutions:
            other_score = weighted_scores[other_solution]
            diff = best_score - other_score

            recommendation += f"- vs {other_solution}: "
            recommendation += f"+{diff:.2f}分 "

            if diff > 1:
                recommendation += "（明显优势）\n"
            elif diff > 0.5:
                recommendation += "（略有优势）\n"
            else:
                recommendation += "（接近）\n"

        recommendation += "\n"

    # 最终建议
    recommendation += "**最终建议**:\n\n"

    if best_score >= 8:
        recommendation += f"✅ 强烈推荐使用 {best_solution}，综合表现优秀\n"
    elif best_score >= 6.5:
        recommendation += f"✅ 推荐使用 {best_solution}，但需要关注弱项\n"
    else:
        recommendation += f"⚠️ {best_solution} 是相对最佳，但所有方案都有明显不足，建议重新调研\n"

    return recommendation


def generate_decision_entry(solutions, criteria, weights, scores, weighted_scores, recommendation):
    """生成决策记录"""

    md = f"## 技术方案对比\n\n"
    md += f"**对比时间**: {datetime.now().strftime('%Y-%m-%d %H:%M')}\n\n"
    md += f"**对比方案**: {', '.join(solutions)}\n\n"

    # 对比表格
    md += generate_comparison_table(
        solutions, criteria, weights, scores, weighted_scores
    )

    md += "\n"

    # 推荐方案
    md += recommendation

    md += "\n---\n"

    return md


def is_interactive_mode():
    """检查是否为交互式模式"""

    # 可以通过环境变量或参数控制
    import sys
    return sys.stdin.isatty()
```

## 输出示例

### 控制台输出

```
🔍 技术方案对比工具

📋 对比方案: Zustand, Jotai, Recoil

使用默认对比维度:
  1. 易用性
  2. 性能
  3. 生态
  4. 成熟度
  5. 学习成本
  6. 维护性

📊 维度权重:
  易用性: 16.67%
  性能: 16.67%
  生态: 16.67%
  成熟度: 16.67%
  学习成本: 16.67%
  维护性: 16.67%

============================================================

📝 评分: Zustand

  易用性: 9.0/10
  性能: 8.5/10
  生态: 7.5/10
  成熟度: 8.0/10
  学习成本: 9.0/10
  维护性: 8.0/10

📝 评分: Jotai

  易用性: 8.5/10
  性能: 9.0/10
  生态: 7.0/10
  成熟度: 7.5/10
  学习成本: 8.0/10
  维护性: 7.5/10

📝 评分: Recoil

  易用性: 7.0/10
  性能: 8.0/10
  生态: 8.5/10
  成熟度: 7.0/10
  学习成本: 6.5/10
  维护性: 8.0/10

📊 技术方案对比表

| 方案 | 易用性 | 性能 | 生态 | 成熟度 | 学习成本 | 维护性 | 加权总分 |
|---|---|---|---|---|---|---|---|
| **权重** | 16.7% | 16.7% | 16.7% | 16.7% | 16.7% | 16.7% | - |
| **Zustand** | 9.0 | 8.5 | 7.5 | 8.0 | 9.0 | 8.0 | **8.33** |
| **Jotai** | 8.5 | 9.0 | 7.0 | 7.5 | 8.0 | 7.5 | **7.92** |
| **Recoil** | 7.0 | 8.0 | 8.5 | 7.0 | 6.5 | 8.0 | **7.50** |

🏆 推荐方案: Zustand

**综合评分**: 8.33/10

**优势**:
- 易用性: 9.0/10 ✅
- 学习成本: 9.0/10 ✅
- 性能: 8.5/10 ✅

**与其他方案对比**:

- vs Jotai: +0.41分 （接近）
- vs Recoil: +0.83分 （略有优势）

**最终建议**:

✅ 强烈推荐使用 Zustand，综合表现优秀

✅ 对比结果已保存到: ./docs/features/001-state-management/decisions.md
```

## 最佳实践

### 1. 选择合适的对比维度

**不同场景使用不同维度**:

```python
# 库/框架选型
criteria = "易用性,性能,生态,成熟度,学习成本,维护性"

# 数据库选型
criteria = "性能,可靠性,扩展性,成本,运维复杂度"

# 部署方案选型
criteria = "成本,可靠性,扩展性,运维复杂度,迁移难度"
```

### 2. 设置合理权重

**根据项目需求调整权重**:

```python
# 快速原型项目 - 重视易用性和学习成本
weights = "0.3,0.1,0.2,0.1,0.3,0.0"

# 生产级项目 - 重视性能和可靠性
weights = "0.15,0.3,0.2,0.25,0.05,0.05"

# 长期维护项目 - 重视生态和维护性
weights = "0.1,0.2,0.25,0.2,0.05,0.2"
```

### 3. 客观评分

**评分依据**:
- 基于实际调研数据
- 参考社区反馈
- 查看GitHub star/issue数
- 阅读技术文章和对比
- 如有可能，运行minimal-demo验证

**避免主观臆断**:
- ❌ 凭感觉打分
- ❌ 只看某一个维度
- ❌ 忽视项目实际需求
- ✅ 基于数据和事实
- ✅ 综合多个信息源
- ✅ 考虑团队实际情况

### 4. 记录决策理由

对比完成后应该记录:
- 为什么选择这些对比维度
- 权重如何确定
- 各维度评分依据
- 最终选择的理由
- 可能的风险和应对

## 与其他工具配合

### 1. 完整调研流程

```bash
# Step 1: 网络调研
/web-research "React状态管理方案对比"

# Step 2: GitHub搜索
/github-search "zustand"
/github-search "jotai"
/github-search "recoil"

# Step 3: 克隆参考项目
/clone-reference https://github.com/pmndrs/zustand

# Step 4: 最小化验证
/minimal-demo --type frontend --objective "验证Zustand状态管理"

# Step 5: 技术对比（基于前面调研）
/tech-comparison --solutions "Zustand,Jotai,Recoil"
```

### 2. 对比结果应用

对比完成后:
1. 记录到decisions.md
2. 更新plan.md的技术选型部分
3. 继续Phase 5架构设计
4. 在实施计划中说明选型理由

## 评分参考标准

### 易用性 (0-10)

- **9-10分**: API极简，文档完善，示例丰富
- **7-8分**: API友好，文档齐全
- **5-6分**: API一般，文档基本够用
- **3-4分**: API复杂，文档不足
- **0-2分**: 难以上手，缺少文档

### 性能 (0-10)

- **9-10分**: 性能优异，benchmark领先
- **7-8分**: 性能良好，满足大部分场景
- **5-6分**: 性能一般，可能有瓶颈
- **3-4分**: 性能较差，有明显问题
- **0-2分**: 性能很差，不可用

### 生态 (0-10)

- **9-10分**: 社区活跃，插件丰富，工具完善
- **7-8分**: 社区活跃，有一定生态
- **5-6分**: 社区一般，基本工具齐全
- **3-4分**: 社区较小，生态不足
- **0-2分**: 社区冷清，缺少生态

### 成熟度 (0-10)

- **9-10分**: 版本稳定，广泛应用于生产
- **7-8分**: 版本稳定，有生产案例
- **5-6分**: 基本稳定，较少生产使用
- **3-4分**: 不够稳定，频繁变更
- **0-2分**: 实验性质，不建议生产使用

### 学习成本 (0-10)

- **9-10分**: 1-2天即可上手
- **7-8分**: 3-5天可以熟练使用
- **5-6分**: 1-2周学习周期
- **3-4分**: 需要数周学习
- **0-2分**: 学习曲线陡峭，需要长期学习

### 维护性 (0-10)

- **9-10分**: 活跃维护，快速响应issue
- **7-8分**: 定期维护，issue处理及时
- **5-6分**: 维护一般，issue积压
- **3-4分**: 维护滞后，问题较多
- **0-2分**: 基本不维护，大量未解决问题

## 注意事项

### 1. 避免评分偏见

- 不要因为熟悉某个方案就高分
- 不要因为陌生就低分
- 基于客观事实评分

### 2. 权重设置合理

- 权重总和必须为1
- 根据项目实际需求设置
- 关键维度可以给更高权重

### 3. 考虑团队因素

- 团队技术栈熟悉度
- 学习意愿和能力
- 项目时间压力

### 4. 定期重评

技术发展快速，应该:
- 定期重新评估选型
- 关注新兴方案
- 更新对比数据

---

**用于**: Plan探索模式（技术对比阶段）
**输出**: 对比表格 + 推荐方案 + 更新decisions.md
**可被其他skills调用**: 是
**交互式**: 支持（评分阶段）
**版本**: 1.0
**最后更新**: 2026-01-20
