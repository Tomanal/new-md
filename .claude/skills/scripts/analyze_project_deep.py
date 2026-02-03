#!/usr/bin/env python3
"""
项目深度代码分析脚本
用于半成品项目的完全梳理，帮助LLM全面理解项目
"""

import os
import json
import re
from pathlib import Path
from collections import defaultdict
from typing import Dict, List, Set
import ast

class ProjectAnalyzer:
    def __init__(self, project_root: str, output_dir: str = "./project_analysis"):
        self.project_root = Path(project_root)
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)

        self.stats = {
            "frontend": {
                "components": [],
                "pages": [],
                "api_calls": [],
                "state_management": [],
                "unused_components": []
            },
            "backend": {
                "models": [],
                "endpoints": [],
                "services": [],
                "unused_models": []
            },
            "issues": {
                "unused_files": [],
                "duplicate_code": [],
                "deprecated_imports": [],
                "missing_tests": []
            }
        }

    def analyze_all(self):
        """执行完整分析"""
        print("🔍 开始深度代码分析...")

        self.analyze_frontend()
        self.analyze_backend()
        self.detect_unused_code()
        self.analyze_data_flow()
        self.generate_reports()

        print("✅ 深度代码分析完成！")

    def analyze_frontend(self):
        """分析前端代码"""
        print("📱 分析前端代码...")

        # 查找前端目录
        frontend_dirs = []
        if (self.project_root / "frontend" / "src").exists():
            frontend_dirs.append(self.project_root / "frontend" / "src")
        if (self.project_root / "src").exists() and not (self.project_root / "backend").exists():
            frontend_dirs.append(self.project_root / "src")

        for frontend_dir in frontend_dirs:
            # 分析组件
            self._analyze_react_components(frontend_dir)

            # 分析API调用
            self._analyze_api_calls(frontend_dir)

            # 分析状态管理
            self._analyze_state_management(frontend_dir)

    def _analyze_react_components(self, src_dir: Path):
        """分析React组件"""
        component_files = list(src_dir.rglob("*.jsx")) + list(src_dir.rglob("*.tsx"))

        for file in component_files:
            try:
                content = file.read_text(encoding='utf-8')

                # 提取组件名
                component_match = re.search(r'(function|const)\s+(\w+)', content)
                if component_match:
                    component_name = component_match.group(2)

                    # 检查是否有对应的CSS
                    css_file = file.with_suffix('.css')
                    has_css = css_file.exists()

                    # 检查是否被使用
                    is_used = self._is_component_used(component_name, src_dir)

                    component_info = {
                        "name": component_name,
                        "path": str(file.relative_to(self.project_root)),
                        "has_css": has_css,
                        "is_used": is_used,
                        "lines": len(content.splitlines())
                    }

                    self.stats["frontend"]["components"].append(component_info)

                    if not is_used:
                        self.stats["frontend"]["unused_components"].append(component_info)

            except Exception as e:
                print(f"⚠️ 分析组件失败 {file}: {e}")

    def _is_component_used(self, component_name: str, src_dir: Path) -> bool:
        """检查组件是否被使用"""
        # 在所有JS/TS文件中搜索import或使用
        pattern = re.compile(rf'import.*{component_name}|<{component_name}')

        for file in src_dir.rglob("*.js*"):
            try:
                content = file.read_text(encoding='utf-8')
                if pattern.search(content):
                    return True
            except:
                pass

        return False

    def _analyze_api_calls(self, src_dir: Path):
        """分析API调用"""
        api_pattern = re.compile(r'(fetch|axios\.(get|post|put|delete|patch))\s*\(\s*[\'"`]([^\'"` ]+)[\'"`]')

        for file in src_dir.rglob("*.js*"):
            try:
                content = file.read_text(encoding='utf-8')
                matches = api_pattern.findall(content)

                for match in matches:
                    api_info = {
                        "file": str(file.relative_to(self.project_root)),
                        "method": match[1] if match[1] else "GET",
                        "endpoint": match[2]
                    }
                    self.stats["frontend"]["api_calls"].append(api_info)

            except Exception as e:
                pass

    def _analyze_state_management(self, src_dir: Path):
        """分析状态管理"""
        # 检测useState, useContext, Redux等
        for file in src_dir.rglob("*.js*"):
            try:
                content = file.read_text(encoding='utf-8')

                # useState
                if "useState" in content:
                    count = len(re.findall(r'useState', content))
                    self.stats["frontend"]["state_management"].append({
                        "file": str(file.relative_to(self.project_root)),
                        "type": "useState",
                        "count": count
                    })

                # Redux
                if "useSelector" in content or "useDispatch" in content:
                    self.stats["frontend"]["state_management"].append({
                        "file": str(file.relative_to(self.project_root)),
                        "type": "Redux",
                        "hooks": []
                    })
            except:
                pass

    def analyze_backend(self):
        """分析后端代码"""
        print("🔧 分析后端代码...")

        backend_dir = self.project_root / "backend"
        if not backend_dir.exists():
            return

        # 分析模型
        self._analyze_models(backend_dir)

        # 分析API端点
        self._analyze_endpoints(backend_dir)

        # 分析服务层
        self._analyze_services(backend_dir)

    def _analyze_models(self, backend_dir: Path):
        """分析数据模型"""
        model_files = list(backend_dir.rglob("models/*.py"))

        for file in model_files:
            try:
                content = file.read_text(encoding='utf-8')
                tree = ast.parse(content)

                for node in ast.walk(tree):
                    if isinstance(node, ast.ClassDef):
                        model_info = {
                            "name": node.name,
                            "file": str(file.relative_to(self.project_root)),
                            "fields": [],
                            "is_used": False
                        }

                        # 提取字段
                        for item in node.body:
                            if isinstance(item, ast.AnnAssign):
                                if isinstance(item.target, ast.Name):
                                    model_info["fields"].append(item.target.id)

                        # 检查是否被使用
                        model_info["is_used"] = self._is_model_used(node.name, backend_dir)

                        self.stats["backend"]["models"].append(model_info)

                        if not model_info["is_used"]:
                            self.stats["backend"]["unused_models"].append(model_info)

            except Exception as e:
                print(f"⚠️ 分析模型失败 {file}: {e}")

    def _is_model_used(self, model_name: str, backend_dir: Path) -> bool:
        """检查模型是否被使用"""
        pattern = re.compile(rf'from.*import.*{model_name}|{model_name}\(')

        for file in backend_dir.rglob("*.py"):
            try:
                content = file.read_text(encoding='utf-8')
                if pattern.search(content):
                    return True
            except:
                pass

        return False

    def _analyze_endpoints(self, backend_dir: Path):
        """分析API端点"""
        router_pattern = re.compile(r'@\w+\.(get|post|put|delete|patch)\s*\(\s*[\'"]([^\'"]+)[\'"]')

        router_files = list(backend_dir.rglob("*router*.py")) + list(backend_dir.rglob("api/*.py"))

        for file in router_files:
            try:
                content = file.read_text(encoding='utf-8')
                matches = router_pattern.findall(content)

                for method, path in matches:
                    endpoint_info = {
                        "method": method.upper(),
                        "path": path,
                        "file": str(file.relative_to(self.project_root))
                    }
                    self.stats["backend"]["endpoints"].append(endpoint_info)

            except Exception as e:
                pass

    def _analyze_services(self, backend_dir: Path):
        """分析服务层"""
        service_files = list(backend_dir.rglob("service*.py")) + list(backend_dir.rglob("*_service.py"))

        for file in service_files:
            service_info = {
                "name": file.stem,
                "path": str(file.relative_to(self.project_root)),
                "functions": []
            }

            try:
                content = file.read_text(encoding='utf-8')
                tree = ast.parse(content)

                for node in ast.walk(tree):
                    if isinstance(node, ast.FunctionDef):
                        service_info["functions"].append(node.name)

                self.stats["backend"]["services"].append(service_info)

            except Exception as e:
                pass

    def detect_unused_code(self):
        """检测无用代码"""
        print("🔎 检测无用代码...")

        # 检测未使用的文件（没有import引用）
        self._detect_unused_files()

        # 检测重复代码
        # self._detect_duplicate_code()

    def _detect_unused_files(self):
        """检测未使用的文件"""
        # 简单实现：检查是否有其他文件import
        all_py_files = list(self.project_root.rglob("*.py"))

        for file in all_py_files:
            if "__pycache__" in str(file) or "test" in str(file):
                continue

            file_name = file.stem
            is_used = False

            # 检查是否被import
            for other_file in all_py_files:
                if other_file == file:
                    continue

                try:
                    content = other_file.read_text(encoding='utf-8')
                    if f"import {file_name}" in content or f"from {file_name}" in content:
                        is_used = True
                        break
                except:
                    pass

            if not is_used and file.stat().st_size > 0:
                # 检查是否是入口文件
                if file.name not in ["main.py", "__init__.py", "manage.py", "app.py"]:
                    self.stats["issues"]["unused_files"].append({
                        "file": str(file.relative_to(self.project_root)),
                        "size": file.stat().st_size
                    })

    def analyze_data_flow(self):
        """分析数据流向"""
        print("🌊 分析数据流向...")

        # 前端 → 后端 映射
        frontend_apis = {api["endpoint"] for api in self.stats["frontend"]["api_calls"]}
        backend_endpoints = {f"{ep['method']} {ep['path']}" for ep in self.stats["backend"]["endpoints"]}

        # 找出前端调用但后端没有的API
        missing_apis = []
        for api_call in self.stats["frontend"]["api_calls"]:
            endpoint = api_call["endpoint"]
            method = api_call["method"]

            # 简单匹配
            found = False
            for be_endpoint in self.stats["backend"]["endpoints"]:
                if endpoint in be_endpoint["path"]:
                    found = True
                    break

            if not found:
                missing_apis.append(api_call)

        if missing_apis:
            self.stats["issues"]["missing_backend_apis"] = missing_apis

    def generate_reports(self):
        """生成分析报告"""
        print("📝 生成分析报告...")

        # 生成前端报告
        self._generate_frontend_report()

        # 生成后端报告
        self._generate_backend_report()

        # 生成问题报告
        self._generate_issues_report()

        # 生成JSON数据
        self._save_json_data()

    def _generate_frontend_report(self):
        """生成前端报告"""
        report_file = self.output_dir / "07_frontend_deep_analysis.md"

        with open(report_file, 'w', encoding='utf-8') as f:
            f.write("# 前端深度分析\n\n")

            # 组件分析
            f.write("## 组件分析\n\n")
            f.write(f"**总计**: {len(self.stats['frontend']['components'])} 个组件\n\n")

            if self.stats['frontend']['unused_components']:
                f.write("### ⚠️ 未使用的组件\n\n")
                for comp in self.stats['frontend']['unused_components']:
                    f.write(f"- `{comp['name']}` ({comp['path']})\n")
                f.write("\n")

            # API调用分析
            f.write("## API调用分析\n\n")
            f.write(f"**总计**: {len(self.stats['frontend']['api_calls'])} 个API调用\n\n")

            api_by_endpoint = defaultdict(list)
            for api in self.stats['frontend']['api_calls']:
                api_by_endpoint[api['endpoint']].append(api)

            for endpoint, calls in api_by_endpoint.items():
                f.write(f"### `{endpoint}`\n")
                for call in calls:
                    f.write(f"- {call['method']} (在 `{call['file']}`)\n")
                f.write("\n")

            # 状态管理
            f.write("## 状态管理\n\n")
            for state in self.stats['frontend']['state_management']:
                f.write(f"- `{state['file']}`: {state['type']}\n")

    def _generate_backend_report(self):
        """生成后端报告"""
        report_file = self.output_dir / "08_backend_deep_analysis.md"

        with open(report_file, 'w', encoding='utf-8') as f:
            f.write("# 后端深度分析\n\n")

            # 模型分析
            f.write("## 数据模型\n\n")
            f.write(f"**总计**: {len(self.stats['backend']['models'])} 个模型\n\n")

            for model in self.stats['backend']['models']:
                status = "✅" if model['is_used'] else "⚠️"
                f.write(f"### {status} {model['name']}\n\n")
                f.write(f"**文件**: `{model['file']}`\n\n")
                f.write(f"**字段**: {', '.join(model['fields'])}\n\n")

            if self.stats['backend']['unused_models']:
                f.write("### ⚠️ 未使用的模型\n\n")
                for model in self.stats['backend']['unused_models']:
                    f.write(f"- `{model['name']}` ({model['file']})\n")
                f.write("\n")

            # API端点
            f.write("## API端点\n\n")
            f.write(f"**总计**: {len(self.stats['backend']['endpoints'])} 个端点\n\n")

            endpoints_by_file = defaultdict(list)
            for ep in self.stats['backend']['endpoints']:
                endpoints_by_file[ep['file']].append(ep)

            for file, endpoints in endpoints_by_file.items():
                f.write(f"### `{file}`\n\n")
                for ep in endpoints:
                    f.write(f"- `{ep['method']} {ep['path']}`\n")
                f.write("\n")

            # 服务层
            f.write("## 服务层\n\n")
            for service in self.stats['backend']['services']:
                f.write(f"### `{service['name']}`\n\n")
                f.write(f"**路径**: `{service['path']}`\n\n")
                f.write(f"**函数**: {', '.join(service['functions'])}\n\n")

    def _generate_issues_report(self):
        """生成问题报告"""
        report_file = self.output_dir / "09_code_issues.md"

        with open(report_file, 'w', encoding='utf-8') as f:
            f.write("# 代码问题检测\n\n")

            # 未使用的文件
            if self.stats['issues']['unused_files']:
                f.write("## ⚠️ 可能未使用的文件\n\n")
                for file_info in self.stats['issues']['unused_files']:
                    f.write(f"- `{file_info['file']}` ({file_info['size']} bytes)\n")
                f.write("\n")

            # 未使用的组件
            if self.stats['frontend']['unused_components']:
                f.write("## ⚠️ 未使用的前端组件\n\n")
                for comp in self.stats['frontend']['unused_components']:
                    f.write(f"- `{comp['name']}` ({comp['path']})\n")
                f.write("\n")

            # 未使用的模型
            if self.stats['backend']['unused_models']:
                f.write("## ⚠️ 未使用的数据模型\n\n")
                for model in self.stats['backend']['unused_models']:
                    f.write(f"- `{model['name']}` ({model['file']})\n")
                f.write("\n")

            # 缺失的后端API
            if 'missing_backend_apis' in self.stats['issues']:
                f.write("## ⚠️ 前端调用但后端缺失的API\n\n")
                for api in self.stats['issues']['missing_backend_apis']:
                    f.write(f"- `{api['method']} {api['endpoint']}` (在 `{api['file']}`)\n")
                f.write("\n")

    def _save_json_data(self):
        """保存JSON数据"""
        json_file = self.output_dir / "analysis_data.json"

        with open(json_file, 'w', encoding='utf-8') as f:
            json.dump(self.stats, f, indent=2, ensure_ascii=False)

        print(f"📊 JSON数据已保存: {json_file}")


if __name__ == "__main__":
    import sys

    project_root = sys.argv[1] if len(sys.argv) > 1 else "."
    output_dir = sys.argv[2] if len(sys.argv) > 2 else "./project_analysis"

    analyzer = ProjectAnalyzer(project_root, output_dir)
    analyzer.analyze_all()

    print(f"\n✅ 分析完成！报告位于: {output_dir}")
    print("\n📖 生成的报告:")
    print("   - 07_frontend_deep_analysis.md - 前端深度分析")
    print("   - 08_backend_deep_analysis.md - 后端深度分析")
    print("   - 09_code_issues.md - 代码问题检测")
    print("   - analysis_data.json - 完整JSON数据")
