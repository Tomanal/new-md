#!/usr/bin/env python3
"""
Skill测试验证脚本
自动化测试Skills的可用性和完整性
"""

import os
import json
from pathlib import Path
from typing import Dict, List


class SkillTester:
    """Skills测试验证器"""

    def __init__(self):
        self.test_results = []

    def validate_skill(self, skill_path: str) -> Dict:
        """
        验证单个Skill的可用性

        Args:
            skill_path: Skill目录路径

        Returns:
            测试结果字典
        """
        result = {
            "skill_path": skill_path,
            "skill_name": os.path.basename(skill_path),
            "tests": [],
            "passed": 0,
            "failed": 0,
            "warnings": []
        }

        # Test 1: SKILL.md存在性
        result = self._test_skill_md_exists(skill_path, result)

        # 如果SKILL.md不存在，是致命错误，直接返回
        if result["tests"][0]["status"] == "FAIL":
            return result

        # Test 2: SKILL.md格式和必需字段
        result = self._test_skill_md_format(skill_path, result)

        # Test 3: README.md存在性
        result = self._test_readme_exists(skill_path, result)

        # Test 4: EXAMPLES.md存在性（警告级别）
        result = self._test_examples_exists(skill_path, result)

        # Test 5: scripts目录检查
        result = self._test_scripts_dir(skill_path, result)

        return result

    def _test_skill_md_exists(self, skill_path: str, result: Dict) -> Dict:
        """测试SKILL.md是否存在"""
        skill_md_path = os.path.join(skill_path, "SKILL.md")

        if os.path.exists(skill_md_path):
            result["tests"].append({
                "name": "SKILL.md存在",
                "status": "PASS",
                "details": f"文件路径: {skill_md_path}"
            })
            result["passed"] += 1
        else:
            result["tests"].append({
                "name": "SKILL.md存在",
                "status": "FAIL",
                "details": f"文件不存在: {skill_md_path}"
            })
            result["failed"] += 1

        return result

    def _test_skill_md_format(self, skill_path: str, result: Dict) -> Dict:
        """测试SKILL.md格式和必需字段"""
        skill_md_path = os.path.join(skill_path, "SKILL.md")

        try:
            with open(skill_md_path, 'r', encoding='utf-8') as f:
                content = f.read()

            # 检查YAML front matter
            import re
            import yaml

            yaml_match = re.search(r'^---\s*\n(.*?)\n---', content, re.DOTALL)

            if yaml_match:
                try:
                    metadata = yaml.safe_load(yaml_match.group(1))

                    # 检查必需字段
                    required_fields = ["name", "description", "category"]
                    missing_fields = [f for f in required_fields if f not in metadata]

                    if not missing_fields:
                        result["tests"].append({
                            "name": "必需字段完整",
                            "status": "PASS",
                            "details": f"包含所有必需字段: {required_fields}"
                        })
                        result["passed"] += 1
                    else:
                        result["tests"].append({
                            "name": "必需字段完整",
                            "status": "FAIL",
                            "details": f"缺少字段: {missing_fields}"
                        })
                        result["failed"] += 1

                    # 检查推荐字段
                    recommended_fields = ["tags", "version"]
                    missing_recommended = [f for f in recommended_fields if f not in metadata]

                    if missing_recommended:
                        result["warnings"].append(
                            f"缺少推荐字段: {', '.join(missing_recommended)}"
                        )

                except yaml.YAMLError as e:
                    result["tests"].append({
                        "name": "YAML格式",
                        "status": "FAIL",
                        "details": f"YAML解析错误: {str(e)}"
                    })
                    result["failed"] += 1

            else:
                result["tests"].append({
                    "name": "YAML front matter",
                    "status": "FAIL",
                    "details": "SKILL.md缺少YAML front matter"
                })
                result["failed"] += 1

        except Exception as e:
            result["tests"].append({
                "name": "SKILL.md格式",
                "status": "FAIL",
                "details": f"读取或解析错误: {str(e)}"
            })
            result["failed"] += 1

        return result

    def _test_readme_exists(self, skill_path: str, result: Dict) -> Dict:
        """测试README.md是否存在"""
        readme_path = os.path.join(skill_path, "README.md")

        if os.path.exists(readme_path):
            result["tests"].append({
                "name": "README.md存在",
                "status": "PASS",
                "details": f"文件路径: {readme_path}"
            })
            result["passed"] += 1
        else:
            result["warnings"].append("缺少README.md使用说明")

        return result

    def _test_examples_exists(self, skill_path: str, result: Dict) -> Dict:
        """测试EXAMPLES.md是否存在（警告级别）"""
        examples_path = os.path.join(skill_path, "EXAMPLES.md")

        if os.path.exists(examples_path):
            result["tests"].append({
                "name": "EXAMPLES.md存在",
                "status": "PASS",
                "details": f"文件路径: {examples_path}"
            })
            result["passed"] += 1
        else:
            result["warnings"].append("缺少EXAMPLES.md示例文档")

        return result

    def _test_scripts_dir(self, skill_path: str, result: Dict) -> Dict:
        """测试scripts目录（如果存在）"""
        scripts_dir = os.path.join(skill_path, "scripts")

        if os.path.exists(scripts_dir):
            scripts = [f for f in os.listdir(scripts_dir) if f.endswith(('.py', '.sh', '.js'))]

            if scripts:
                result["warnings"].append(
                    f"Skill包含 {len(scripts)} 个脚本，建议手动检查依赖"
                )
            else:
                result["warnings"].append("scripts目录存在但为空")

        return result

    def validate_multiple_skills(self, skills: List[Dict]) -> List[Dict]:
        """
        批量验证多个Skills

        Args:
            skills: Skills列表（来自find_skills.py的输出）

        Returns:
            测试结果列表
        """
        results = []

        print(f"🧪 开始测试 {len(skills)} 个Skills...")
        print()

        for i, skill in enumerate(skills, 1):
            skill_path = skill.get("path")
            skill_name = skill.get("name", os.path.basename(skill_path))

            print(f"[{i}/{len(skills)}] 测试 {skill_name}...")

            result = self.validate_skill(skill_path)
            results.append(result)

            # 显示测试结果
            if result["failed"] == 0:
                print(f"  ✅ 通过 ({result['passed']}/{result['passed']})")
            else:
                print(f"  ⚠️  部分通过 ({result['passed']}/{result['passed'] + result['failed']})")

            if result["warnings"]:
                print(f"  ⚠️  警告: {len(result['warnings'])} 个")

            print()

        return results

    def generate_summary(self, results: List[Dict]) -> Dict:
        """生成测试摘要"""
        summary = {
            "total_skills": len(results),
            "fully_passed": 0,
            "partially_passed": 0,
            "failed": 0,
            "total_tests": 0,
            "total_passed": 0,
            "total_failed": 0,
            "total_warnings": 0
        }

        for result in results:
            summary["total_tests"] += len(result["tests"])
            summary["total_passed"] += result["passed"]
            summary["total_failed"] += result["failed"]
            summary["total_warnings"] += len(result["warnings"])

            if result["failed"] == 0 and len(result["tests"]) > 0:
                summary["fully_passed"] += 1
            elif result["passed"] > 0:
                summary["partially_passed"] += 1
            else:
                summary["failed"] += 1

        return summary


def main():
    """主函数"""
    import sys

    if len(sys.argv) < 2:
        print("用法: python test_skill.py <skills_json> [output_path]")
        print()
        print("说明:")
        print("  skills_json: find_skills.py的输出JSON文件")
        print("  output_path: 测试结果输出路径（可选）")
        sys.exit(1)

    skills_json = sys.argv[1]
    output_path = sys.argv[2] if len(sys.argv) > 2 else "test_results.json"

    # 读取Skills列表
    with open(skills_json, 'r', encoding='utf-8') as f:
        data = json.load(f)

    skills = data.get("found_skills", [])

    if not skills:
        print("❌ 未找到任何Skills")
        sys.exit(1)

    # 创建测试器
    tester = SkillTester()

    # 批量测试
    results = tester.validate_multiple_skills(skills)

    # 生成摘要
    summary = tester.generate_summary(results)

    # 保存结果
    output = {
        "test_results": results,
        "summary": summary
    }

    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print("=" * 60)
    print("📊 测试摘要")
    print("=" * 60)
    print(f"总Skills数: {summary['total_skills']}")
    print(f"完全通过: {summary['fully_passed']} ✅")
    print(f"部分通过: {summary['partially_passed']} ⚠️")
    print(f"失败: {summary['failed']} ❌")
    print()
    print(f"总测试数: {summary['total_tests']}")
    print(f"通过: {summary['total_passed']}")
    print(f"失败: {summary['total_failed']}")
    print(f"警告: {summary['total_warnings']}")
    print()
    print(f"✅ 测试结果已保存到: {output_path}")


if __name__ == "__main__":
    main()
