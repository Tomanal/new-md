#!/usr/bin/env python3
"""
生成Skills推荐报告（Markdown格式）
"""

import os
import json
from datetime import datetime
from typing import Dict, List


def generate_markdown_report(
    skills_data: Dict,
    test_results: Dict,
    plan_path: str,
    output_path: str
):
    """
    生成Markdown格式的Skills推荐报告

    Args:
        skills_data: find_skills.py的输出
        test_results: test_skill.py的输出
        plan_path: Plan文档路径
        output_path: 报告输出路径
    """

    plan_info = skills_data.get("plan_info", {})
    found_skills = skills_data.get("found_skills", [])
    summary = skills_data.get("summary", {})

    # 整合测试结果
    test_results_dict = {}
    if "test_results" in test_results:
        for result in test_results["test_results"]:
            test_results_dict[result["skill_path"]] = result

    # 开始生成报告
    lines = []

    # 标题
    lines.append("# Skills推荐报告")
    lines.append("")
    lines.append(f"**生成时间**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    lines.append(f"**Plan文档**: `{plan_path}`")
    lines.append(f"**项目类型**: {plan_info.get('project_type', 'Unknown')}")
    lines.append("")
    lines.append("---")
    lines.append("")

    # 推荐摘要
    lines.append("## 📊 推荐摘要")
    lines.append("")
    lines.append(f"- **找到Skills**: {summary.get('total', 0)}个")
    lines.append(f"- **强烈推荐**: {summary.get('highly_recommended', 0)}个 ⭐⭐⭐")
    lines.append(f"- **推荐**: {summary.get('recommended', 0)}个 ⭐⭐")
    lines.append(f"- **可选**: {summary.get('optional', 0)}个 ⭐")
    lines.append("")
    lines.append("---")
    lines.append("")

    # 项目分析
    lines.append("## 📋 项目分析")
    lines.append("")
    lines.append(f"**技术栈**: {', '.join(plan_info.get('tech_stack', []))}")
    lines.append("")
    lines.append(f"**核心需求**: {', '.join(plan_info.get('requirements', []))}")
    lines.append("")
    if plan_info.get('special_needs'):
        lines.append(f"**特殊需求**: {', '.join(plan_info.get('special_needs', []))}")
        lines.append("")
    lines.append("---")
    lines.append("")

    # 分组输出Skills
    highly_recommended = [s for s in found_skills if s["score"] >= 0.8]
    recommended = [s for s in found_skills if 0.6 <= s["score"] < 0.8]
    optional = [s for s in found_skills if 0.5 <= s["score"] < 0.6]

    # 强烈推荐
    if highly_recommended:
        lines.append("## ⭐⭐⭐ 强烈推荐（匹配度 >= 80%）")
        lines.append("")

        for i, skill in enumerate(highly_recommended, 1):
            lines.extend(_format_skill_section(skill, i, test_results_dict, detailed=True))

        lines.append("---")
        lines.append("")

    # 推荐
    if recommended:
        lines.append("## ⭐⭐ 推荐（匹配度 60-80%）")
        lines.append("")

        for i, skill in enumerate(recommended, len(highly_recommended) + 1):
            lines.extend(_format_skill_section(skill, i, test_results_dict, detailed=False))

        lines.append("---")
        lines.append("")

    # 可选
    if optional:
        lines.append("## ⭐ 可选（匹配度 50-60%）")
        lines.append("")

        for i, skill in enumerate(optional, len(highly_recommended) + len(recommended) + 1):
            lines.extend(_format_skill_section(skill, i, test_results_dict, detailed=False))

        lines.append("---")
        lines.append("")

    # 部署建议
    if highly_recommended:
        lines.append("## 📝 部署建议")
        lines.append("")
        lines.append("### 立即部署（强烈推荐）")
        lines.append("")
        lines.append("建议将以下Skills立即部署到项目：")
        lines.append("")
        lines.append("```bash")
        lines.append("# 部署到项目.claude/skills/")
        for skill in highly_recommended:
            skill_name = skill["name"]
            lines.append(f"cp -r {skill['path']} .claude/skills/{skill_name}")
        lines.append("```")
        lines.append("")

    # 注意事项
    warnings_section = _generate_warnings_section(found_skills, test_results_dict)
    if warnings_section:
        lines.extend(warnings_section)

    # 下一步
    lines.append("## 🚀 下一步")
    lines.append("")
    lines.append("1. ✅ 审查推荐的Skills")
    lines.append("2. ✅ 部署强烈推荐的Skills")
    lines.append("3. ✅ 更新Plan文档，将Skills集成到实施步骤中")
    lines.append("4. ✅ 测试关键Skills的基本功能")
    lines.append("5. ✅ 继续完成Plan的后续阶段")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append(f"**生成工具**: skill-finder v1.0.0")
    lines.append("")

    # 写入文件
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

    print(f"✅ Markdown报告已生成: {output_path}")


def _format_skill_section(
    skill: Dict,
    index: int,
    test_results: Dict,
    detailed: bool = True
) -> List[str]:
    """格式化单个Skill的章节"""
    lines = []

    name = skill["name"]
    score = skill["score"]
    metadata = skill["metadata"]
    path = skill["path"]

    # 获取测试结果
    test_result = test_results.get(path)

    # 标题
    lines.append(f"### {index}. {name}")
    lines.append("")

    # 基本信息
    lines.append(f"- **匹配度**: {int(score * 100)}%")
    lines.append(f"- **路径**: `{path}`")

    if "category" in metadata:
        lines.append(f"- **分类**: {metadata['category']}")

    if "description" in metadata:
        lines.append(f"- **描述**: {metadata['description']}")

    # 测试结果
    if test_result:
        passed = test_result.get("passed", 0)
        failed = test_result.get("failed", 0)
        total = passed + failed

        if failed == 0:
            lines.append(f"- **测试结果**: ✅ 通过 ({passed}/{total})")
        else:
            lines.append(f"- **测试结果**: ⚠️ 部分通过 ({passed}/{total})")

        if test_result.get("warnings"):
            lines.append(f"- **警告**: {len(test_result['warnings'])} 个")

    if "tags" in metadata and metadata["tags"]:
        lines.append(f"- **标签**: {', '.join(metadata['tags'])}")

    lines.append("")

    # 详细信息（仅强烈推荐显示）
    if detailed:
        lines.append("**为什么推荐**:")
        lines.append("- ✅ 与项目需求高度匹配")

        if test_result and test_result.get("warnings"):
            lines.append("")
            lines.append("**注意事项**:")
            for warning in test_result["warnings"][:2]:  # 只显示前2个警告
                lines.append(f"- ⚠️ {warning}")

        lines.append("")

    return lines


def _generate_warnings_section(found_skills: List[Dict], test_results: Dict) -> List[str]:
    """生成注意事项章节"""
    lines = []
    warnings = []

    for skill in found_skills:
        path = skill["path"]
        test_result = test_results.get(path)

        if test_result and test_result.get("warnings"):
            for warning in test_result["warnings"]:
                warnings.append(f"- **{skill['name']}**: {warning}")

    if warnings:
        lines.append("## ⚠️ 注意事项")
        lines.append("")
        lines.append("### 测试警告")
        lines.append("")
        lines.extend(warnings)
        lines.append("")
        lines.append("---")
        lines.append("")

    return lines


def main():
    """主函数"""
    import sys

    if len(sys.argv) < 4:
        print("用法: python generate_report.py <skills_json> <test_results_json> <plan_path> [output_path]")
        sys.exit(1)

    skills_json = sys.argv[1]
    test_results_json = sys.argv[2]
    plan_path = sys.argv[3]
    output_path = sys.argv[4] if len(sys.argv) > 4 else "skills_recommendation.md"

    # 读取数据
    with open(skills_json, 'r', encoding='utf-8') as f:
        skills_data = json.load(f)

    with open(test_results_json, 'r', encoding='utf-8') as f:
        test_results = json.load(f)

    # 生成报告
    generate_markdown_report(skills_data, test_results, plan_path, output_path)


if __name__ == "__main__":
    main()
