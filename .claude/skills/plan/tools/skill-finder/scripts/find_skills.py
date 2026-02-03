#!/usr/bin/env python3
"""
Skill Finder - 线上Skills搜索脚本
从skillslm.com、Claude Code插件市场等线上渠道搜索Skills
"""

import os
import re
import json
import yaml
from pathlib import Path
from typing import Dict, List, Set, Tuple
from collections import Counter


class SkillFinder:
    """Skills线上搜索和匹配引擎"""

    def __init__(self, config: Dict = None):
        self.config = config or self.load_default_config()
        self.plan_info = {}
        self.found_skills = []

    def load_default_config(self) -> Dict:
        """加载默认配置"""
        return {
            "search": {
                "online_sources": [
                    {
                        "name": "skillslm.com",
                        "url": "https://skillslm.com",
                        "type": "web"
                    },
                    {
                        "name": "skills.sh",
                        "url": "https://skills.sh/expo/skills",
                        "type": "web"
                    },
                    {
                        "name": "Claude Code Skills",
                        "url": "https://github.com/topics/claude-code-skill",
                        "type": "github"
                    }
                ],
                "min_match_score": 0.5,
                "max_results": 20
            },
            "testing": {
                "enabled": True,
                "timeout": 30
            },
            "output": {
                "format": "markdown",
                "sort_by": "score"
            }
        }

    def parse_plan_document(self, plan_path: str) -> Dict:
        """
        解析Plan文档，提取关键信息

        Args:
            plan_path: Plan文档路径

        Returns:
            提取的信息字典
        """
        if not os.path.exists(plan_path):
            raise FileNotFoundError(f"Plan文档不存在: {plan_path}")

        with open(plan_path, 'r', encoding='utf-8') as f:
            content = f.read()

        self.plan_info = {
            "project_type": self._detect_project_type(content),
            "tech_stack": self._extract_tech_stack(content),
            "requirements": self._extract_requirements(content),
            "keywords": self._extract_keywords(content),
            "special_needs": self._detect_special_needs(content)
        }

        return self.plan_info

    def _detect_project_type(self, content: str) -> str:
        """检测项目类型"""
        content_lower = content.lower()

        if any(k in content_lower for k in ["web应用", "网站", "webapp", "前端"]):
            return "Web"
        elif any(k in content_lower for k in ["mobile", "移动应用", "app", "ios", "android"]):
            return "Mobile"
        elif any(k in content_lower for k in ["cli", "命令行", "command line"]):
            return "CLI"
        elif any(k in content_lower for k in ["library", "sdk", "包", "库"]):
            return "Library"
        else:
            return "Unknown"

    def _extract_tech_stack(self, content: str) -> List[str]:
        """提取技术栈"""
        tech_stack = []

        # 常见技术栈关键词
        tech_patterns = {
            "React": r"\breact\b",
            "Vue": r"\bvue\b",
            "Next.js": r"\bnext\.?js\b",
            "FastAPI": r"\bfastapi\b",
            "Django": r"\bdjango\b",
            "Flask": r"\bflask\b",
            "PostgreSQL": r"\bpostgresql\b|\bpostgres\b",
            "MySQL": r"\bmysql\b",
            "MongoDB": r"\bmongodb\b",
            "Redis": r"\bredis\b",
            "Docker": r"\bdocker\b",
            "Kubernetes": r"\bkubernetes\b|\bk8s\b"
        }

        content_lower = content.lower()
        for tech, pattern in tech_patterns.items():
            if re.search(pattern, content_lower):
                tech_stack.append(tech)

        return tech_stack

    def _extract_requirements(self, content: str) -> List[str]:
        """提取核心需求"""
        requirements = []

        # 需求关键词模式
        requirement_patterns = {
            "UI美观": r"美观|ui|界面|设计|样式|风格",
            "性能优化": r"性能|优化|快速|高效|speed|performance",
            "安全": r"安全|security|认证|授权|auth",
            "测试": r"测试|test|qa|质量",
            "部署": r"部署|deploy|发布|上线",
            "监控": r"监控|monitor|日志|logging",
            "协作": r"协作|并行|多人|团队|collaboration"
        }

        content_lower = content.lower()
        for req, pattern in requirement_patterns.items():
            if re.search(pattern, content_lower):
                requirements.append(req)

        return requirements

    def _extract_keywords(self, content: str) -> List[str]:
        """提取关键词（高频词汇）"""
        # 移除Markdown标记
        content = re.sub(r'#+\s', '', content)
        content = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', content)
        content = re.sub(r'`[^`]+`', '', content)

        # 分词
        words = re.findall(r'[\u4e00-\u9fff]+|\b[a-zA-Z]+\b', content.lower())

        # 过滤停用词
        stop_words = {'的', '是', '在', '和', '与', '等', '及', 'the', 'is', 'and', 'or', 'to', 'a', 'an'}
        words = [w for w in words if w not in stop_words and len(w) > 1]

        # 统计频率，取前20个
        word_freq = Counter(words)
        keywords = [word for word, _ in word_freq.most_common(20)]

        return keywords

    def _detect_special_needs(self, content: str) -> List[str]:
        """检测特殊需求"""
        special_needs = []

        content_lower = content.lower()

        # 特殊场景检测
        if re.search(r'并行|parallel|多终端|multi-agent', content_lower):
            special_needs.append("parallel_development")

        if re.search(r'devops|部署|deploy|docker|kubernetes', content_lower):
            special_needs.append("devops")

        if re.search(r'截图|screenshot|ui验证', content_lower):
            special_needs.append("ui_testing")

        if re.search(r'样式|风格|design system|设计规范', content_lower):
            special_needs.append("style_guide")

        if re.search(r'入门|onboarding|新人|学习', content_lower):
            special_needs.append("onboarding")

        return special_needs

    def search_online_skills(self) -> List[Dict]:
        """
        从线上渠道搜索Skills

        搜索源:
        1. skillslm.com - Skills LLM市场
        2. GitHub - Claude Code Skills主题
        3. 其他线上渠道

        注意: 实际执行时需要使用WebSearch或WebFetch工具
        这里提供搜索查询构建和结果解析逻辑
        """
        found_skills = []

        print("🔍 开始线上搜索Skills...")

        # 构建搜索查询
        search_queries = self._build_search_queries()

        print(f"   生成 {len(search_queries)} 个搜索查询")

        # 为每个查询生成搜索指令
        for i, query in enumerate(search_queries, 1):
            print(f"\n📝 搜索查询 {i}/{len(search_queries)}:")
            print(f"   查询: {query['query']}")
            print(f"   来源: {query['source']}")
            print(f"   URL: {query['url']}")

            # 生成搜索命令（需要在实际运行时执行）
            search_instruction = self._generate_search_instruction(query)
            print(f"   指令: {search_instruction}")

        # 模拟结果（实际运行时从WebSearch获取）
        print("\n⚠️  注意: 实际搜索需要运行时使用WebSearch工具")
        print("   当前输出为搜索指令模板\n")

        # 保存搜索指令到文件
        search_instructions = {
            "plan_info": self.plan_info,
            "search_queries": search_queries,
            "instructions": [
                self._generate_search_instruction(q) for q in search_queries
            ]
        }

        return found_skills, search_instructions

    def _build_search_queries(self) -> List[Dict]:
        """构建搜索查询"""
        queries = []

        # 提取关键信息
        tech_stack = self.plan_info.get("tech_stack", [])
        requirements = self.plan_info.get("requirements", [])
        project_type = self.plan_info.get("project_type", "")
        keywords = self.plan_info.get("keywords", [])[:5]  # 取前5个关键词

        # 1. skillslm.com搜索
        # 基于技术栈搜索
        for tech in tech_stack[:3]:  # 最多3个技术栈
            queries.append({
                "query": f"{tech} skill claude code",
                "source": "skillslm.com",
                "url": f"https://skillslm.com/search?q={tech}+skill",
                "priority": "high"
            })

        # 基于需求搜索
        for req in requirements[:3]:  # 最多3个需求
            queries.append({
                "query": f"{req} skill claude",
                "source": "skillslm.com",
                "url": f"https://skillslm.com/search?q={req}+skill",
                "priority": "medium"
            })

        # 2. skills.sh搜索
        # 基于技术栈搜索
        for tech in tech_stack[:2]:  # 最多2个技术栈
            queries.append({
                "query": f"{tech} skill",
                "source": "skills.sh",
                "url": f"https://skills.sh/expo/skills?search={tech}",
                "priority": "high"
            })

        # 3. GitHub搜索
        # Claude Code Skills主题
        github_query = f"claude-code-skill {' '.join(tech_stack[:2])}"
        queries.append({
            "query": github_query,
            "source": "GitHub",
            "url": f"https://github.com/search?q={github_query.replace(' ', '+')}+topic:claude-code-skill",
            "priority": "high"
        })

        # 3. 通用搜索
        # 项目类型 + 关键需求
        if requirements:
            general_query = f"{project_type} {requirements[0]} claude code skill"
            queries.append({
                "query": general_query,
                "source": "Web",
                "url": f"search:{general_query}",
                "priority": "medium"
            })

        return queries

    def _generate_search_instruction(self, query: Dict) -> str:
        """生成搜索指令（供实际运行时使用）"""

        if query["source"] == "skillslm.com":
            return f"""
# 搜索指令 - skillslm.com

使用WebFetch或WebSearch工具:
- 查询: "{query['query']}"
- URL: {query['url']}
- 提取: Skill名称、描述、标签、作者、评分
- 解析: 查找包含SKILL.md的Skills
- 匹配: 与Plan信息匹配度计算
"""

        elif query["source"] == "skills.sh":
            return f"""
# 搜索指令 - skills.sh

使用WebFetch工具:
- 查询: "{query['query']}"
- URL: {query['url']}
- 提取: Skill名称、描述、类别、下载链接
- 解析: 检查Skill的完整性和格式
- 匹配: 与Plan信息匹配度计算
"""

        elif query["source"] == "GitHub":
            return f"""
# 搜索指令 - GitHub

使用WebSearch或GitHub API:
- 查询: "{query['query']}"
- URL: {query['url']}
- 筛选: topic:claude-code-skill
- 提取: 仓库名称、描述、stars、topics
- 解析: 检查README和SKILL.md
- 匹配: 与Plan信息匹配度计算
"""

        else:
            return f"""
# 搜索指令 - Web通用搜索

使用WebSearch工具:
- 查询: "{query['query']}"
- 范围: 全网搜索
- 筛选: 包含"claude code skill"或"claude skill"
- 提取: 标题、描述、链接
- 验证: 检查是否为有效Skill
- 匹配: 与Plan信息匹配度计算
"""

    def _calculate_match_score(self, skill_meta: Dict) -> float:
        """计算Skills与Plan的匹配度"""
        scores = {
            "keyword_match": 0.0,
            "tech_stack_match": 0.0,
            "purpose_match": 0.0,
            "tag_match": 0.0
        }

        # 1. 关键词匹配（40%）
        plan_keywords = set(self.plan_info.get("keywords", []))
        skill_keywords = set(skill_meta.get("tags", []))

        # 从描述中提取额外关键词
        if "description" in skill_meta:
            desc_words = re.findall(
                r'[\u4e00-\u9fff]+|\b[a-zA-Z]+\b',
                skill_meta["description"].lower()
            )
            skill_keywords.update(desc_words)

        if plan_keywords:
            keyword_overlap = len(plan_keywords & skill_keywords)
            scores["keyword_match"] = keyword_overlap / len(plan_keywords)

        # 2. 技术栈匹配（30%）
        plan_tech = set(t.lower() for t in self.plan_info.get("tech_stack", []))
        skill_desc = skill_meta.get("description", "").lower()
        skill_name = skill_meta.get("name", "").lower()

        tech_matches = 0
        for tech in plan_tech:
            if tech in skill_desc or tech in skill_name:
                tech_matches += 1

        if plan_tech:
            scores["tech_stack_match"] = tech_matches / len(plan_tech)

        # 3. 用途匹配（20%）
        plan_needs = self.plan_info.get("special_needs", [])
        skill_desc_lower = skill_meta.get("description", "").lower()
        skill_name_lower = skill_meta.get("name", "").lower()

        need_matches = 0
        for need in plan_needs:
            need_words = need.replace("_", " ").lower()
            if need_words in skill_desc_lower or need_words in skill_name_lower:
                need_matches += 0.2

        scores["purpose_match"] = min(need_matches, 1.0)

        # 4. 标签匹配（10%）
        plan_reqs = set(r.lower() for r in self.plan_info.get("requirements", []))
        skill_tags = set(t.lower() for t in skill_meta.get("tags", []))

        if plan_reqs:
            tag_overlap = len(plan_reqs & skill_tags)
            scores["tag_match"] = tag_overlap / len(plan_reqs)

        # 加权计算总分
        total_score = (
            scores["keyword_match"] * 0.4 +
            scores["tech_stack_match"] * 0.3 +
            scores["purpose_match"] * 0.2 +
            scores["tag_match"] * 0.1
        )

        return min(total_score, 1.0)

    def sort_skills(self, sort_by: str = "score"):
        """排序Skills"""
        if sort_by == "score":
            self.found_skills.sort(key=lambda x: x["score"], reverse=True)
        elif sort_by == "name":
            self.found_skills.sort(key=lambda x: x["name"])
        elif sort_by == "category":
            self.found_skills.sort(
                key=lambda x: x["metadata"].get("category", "Unknown")
            )


def main():
    """主函数"""
    import sys

    if len(sys.argv) < 2:
        print("用法: python find_skills.py <plan_path> [output_path]")
        sys.exit(1)

    plan_path = sys.argv[1]
    output_path = sys.argv[2] if len(sys.argv) > 2 else "skills_search_instructions.json"

    # 创建搜索器
    finder = SkillFinder()

    print("🔍 解析Plan文档...")
    plan_info = finder.parse_plan_document(plan_path)
    print(f"   项目类型: {plan_info['project_type']}")
    print(f"   技术栈: {', '.join(plan_info['tech_stack'])}")
    print(f"   核心需求: {', '.join(plan_info['requirements'])}")
    print()

    print("🔎 生成线上搜索指令...")
    found_skills, search_instructions = finder.search_online_skills()

    # 保存搜索指令
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(search_instructions, f, indent=2, ensure_ascii=False)

    print(f"\n✅ 搜索指令已保存到: {output_path}")
    print()
    print("📝 使用说明:")
    print("   1. 查看搜索指令文件")
    print("   2. 在实际运行时使用WebSearch工具执行搜索")
    print("   3. 手动或自动收集搜索结果")
    print("   4. 使用test_skill.py验证找到的Skills")
    print("   5. 使用generate_report.py生成推荐报告")


if __name__ == "__main__":
    main()
