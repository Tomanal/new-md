---
name: clone-reference
description: 克隆参考项目工具 - 克隆开源项目到本地进行深入分析
category: Plan Tools
tags: [git, clone, reference, analysis, planning]
parent_skill: plan
---

# Clone Reference - 克隆参考项目工具

## 概述

克隆GitHub开源项目到本地feature/reference/目录，自动分析项目结构、技术栈、关键代码，为实现提供参考。

## 用途

- 克隆优质开源项目到本地
- 自动分析项目结构
- 提取关键实现代码
- 生成项目分析报告
- 为Plan提供实现参考

## 使用方式

```bash
# 克隆项目
/clone-reference https://github.com/pmndrs/zustand

# 克隆并指定名称
/clone-reference https://github.com/xxx/yyy --name my-reference

# 克隆特定分支
/clone-reference https://github.com/xxx/yyy --branch develop

# 浅克隆（节省空间）
/clone-reference https://github.com/xxx/yyy --depth 1
```

## 参数

| 参数 | 类型 | 必需 | 默认值 | 说明 |
|------|------|------|--------|------|
| url | string | 是 | - | GitHub仓库URL |
| name | string | 否 | 自动提取 | 项目名称（保存目录名） |
| branch | string | 否 | main/master | 克隆的分支 |
| depth | integer | 否 | - | 浅克隆深度（1=只克隆最新commit） |

## 工作流程

1. 解析GitHub URL
2. 确定保存目录
3. 克隆项目到feature/reference/
4. 分析项目结构
5. 识别技术栈
6. 提取关键文件
7. 生成ANALYSIS.md报告
8. 更新feature/research.md

## 实现逻辑

```python
def clone_reference(url, name=None, branch=None, depth=None):
    """
    克隆参考项目

    Args:
        url: GitHub仓库URL
        name: 项目名称（可选）
        branch: 分支名（可选）
        depth: 浅克隆深度（可选）

    Returns:
        克隆的项目目录路径
    """

    print(f"📦 克隆参考项目: {url}")

    # 1. 解析URL
    repo_info = parse_github_url(url)
    owner = repo_info["owner"]
    repo = repo_info["repo"]

    if not name:
        name = repo

    print(f"  Owner: {owner}")
    print(f"  Repo: {repo}")

    # 2. 确定保存目录
    feature_dir = get_current_feature_dir()
    reference_dir = f"{feature_dir}/reference"
    project_dir = f"{reference_dir}/{name}"

    os.makedirs(reference_dir, exist_ok=True)

    # 检查是否已存在
    if os.path.exists(project_dir):
        confirm = ask_yes_no(
            f"项目 {name} 已存在，是否删除并重新克隆？"
        )
        if not confirm:
            print("❌ 取消克隆")
            return None

        shutil.rmtree(project_dir)

    # 3. 构建git clone命令
    clone_cmd = f"git clone {url}"

    if branch:
        clone_cmd += f" --branch {branch}"

    if depth:
        clone_cmd += f" --depth {depth}"

    clone_cmd += f" {project_dir}"

    print(f"\n🔽 正在克隆...")
    print(f"  命令: {clone_cmd}")

    # 执行克隆
    result = subprocess.run(
        clone_cmd,
        shell=True,
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        print(f"❌ 克隆失败: {result.stderr}")
        return None

    print(f"✅ 克隆成功: {project_dir}")

    # 4. 分析项目
    print(f"\n🔍 分析项目结构...")

    analysis = analyze_project(project_dir)

    # 5. 生成分析报告
    analysis_md = generate_analysis_markdown(
        name=name,
        url=url,
        owner=owner,
        repo=repo,
        project_dir=project_dir,
        analysis=analysis
    )

    # 保存ANALYSIS.md
    analysis_file = f"{project_dir}/ANALYSIS.md"
    write_file(analysis_file, analysis_md)

    print(f"✅ 分析报告已生成: {analysis_file}")

    # 6. 更新research.md
    research_entry = generate_research_entry(name, url, analysis)
    research_file = f"{feature_dir}/research.md"

    append_to_file(research_file, "\n\n" + research_entry)

    print(f"✅ 已更新: {research_file}")

    # 7. 显示摘要
    display_project_summary(name, analysis)

    return project_dir


def parse_github_url(url):
    """
    解析GitHub URL

    支持格式:
    - https://github.com/owner/repo
    - https://github.com/owner/repo.git
    - git@github.com:owner/repo.git
    """

    import re

    # HTTPS格式
    https_pattern = r"https://github\.com/([^/]+)/([^/\.]+)"
    match = re.search(https_pattern, url)

    if match:
        return {
            "owner": match.group(1),
            "repo": match.group(2)
        }

    # SSH格式
    ssh_pattern = r"git@github\.com:([^/]+)/([^/\.]+)"
    match = re.search(ssh_pattern, url)

    if match:
        return {
            "owner": match.group(1),
            "repo": match.group(2)
        }

    raise ValueError(f"无法解析GitHub URL: {url}")


def analyze_project(project_dir):
    """
    分析项目结构和技术栈

    Returns:
        analysis: {
            "structure": {...},
            "tech_stack": {...},
            "key_files": [...],
            "dependencies": {...},
            "metrics": {...}
        }
    """

    analysis = {}

    # 1. 分析目录结构
    analysis["structure"] = analyze_directory_structure(project_dir)

    # 2. 识别技术栈
    analysis["tech_stack"] = detect_tech_stack(project_dir)

    # 3. 识别关键文件
    analysis["key_files"] = identify_key_files(project_dir)

    # 4. 分析依赖
    analysis["dependencies"] = analyze_dependencies(project_dir)

    # 5. 统计指标
    analysis["metrics"] = calculate_project_metrics(project_dir)

    return analysis


def analyze_directory_structure(project_dir):
    """
    分析目录结构

    Returns:
        {
            "type": "frontend" | "backend" | "fullstack" | "library",
            "framework": "React" | "FastAPI" | ...,
            "directories": {
                "src": True,
                "tests": True,
                "docs": True,
                ...
            }
        }
    """

    structure = {
        "type": "unknown",
        "framework": None,
        "directories": {}
    }

    # 检查关键目录
    key_dirs = [
        "src", "lib", "app", "tests", "test",
        "docs", "examples", "scripts", "public",
        "frontend", "backend", "api", "server", "client"
    ]

    for dir_name in key_dirs:
        dir_path = os.path.join(project_dir, dir_name)
        structure["directories"][dir_name] = os.path.exists(dir_path)

    # 推断项目类型
    if structure["directories"].get("frontend") and structure["directories"].get("backend"):
        structure["type"] = "fullstack"
    elif structure["directories"].get("public") or structure["directories"].get("src"):
        # 检查package.json
        if os.path.exists(f"{project_dir}/package.json"):
            structure["type"] = "frontend"
    elif structure["directories"].get("app") or structure["directories"].get("api"):
        structure["type"] = "backend"
    elif structure["directories"].get("lib"):
        structure["type"] = "library"

    return structure


def detect_tech_stack(project_dir):
    """
    检测技术栈

    Returns:
        {
            "languages": ["Python", "JavaScript"],
            "frameworks": ["React", "FastAPI"],
            "databases": ["PostgreSQL"],
            "tools": ["Docker", "Redis"]
        }
    """

    tech_stack = {
        "languages": [],
        "frameworks": [],
        "databases": [],
        "tools": []
    }

    # 检查package.json
    package_json = f"{project_dir}/package.json"
    if os.path.exists(package_json):
        tech_stack["languages"].append("JavaScript/TypeScript")

        with open(package_json, 'r', encoding='utf-8') as f:
            package_data = json.load(f)

            deps = {**package_data.get("dependencies", {}),
                   **package_data.get("devDependencies", {})}

            # 检测框架
            if "react" in deps:
                tech_stack["frameworks"].append("React")
            if "vue" in deps:
                tech_stack["frameworks"].append("Vue")
            if "next" in deps:
                tech_stack["frameworks"].append("Next.js")
            if "@angular/core" in deps:
                tech_stack["frameworks"].append("Angular")

    # 检查requirements.txt
    requirements_txt = f"{project_dir}/requirements.txt"
    if os.path.exists(requirements_txt):
        tech_stack["languages"].append("Python")

        with open(requirements_txt, 'r', encoding='utf-8') as f:
            reqs = f.read().lower()

            # 检测框架
            if "fastapi" in reqs:
                tech_stack["frameworks"].append("FastAPI")
            if "django" in reqs:
                tech_stack["frameworks"].append("Django")
            if "flask" in reqs:
                tech_stack["frameworks"].append("Flask")

            # 检测数据库
            if "psycopg2" in reqs or "asyncpg" in reqs:
                tech_stack["databases"].append("PostgreSQL")
            if "pymongo" in reqs:
                tech_stack["databases"].append("MongoDB")
            if "redis" in reqs:
                tech_stack["tools"].append("Redis")

    # 检查go.mod
    go_mod = f"{project_dir}/go.mod"
    if os.path.exists(go_mod):
        tech_stack["languages"].append("Go")

    # 检查Cargo.toml
    cargo_toml = f"{project_dir}/Cargo.toml"
    if os.path.exists(cargo_toml):
        tech_stack["languages"].append("Rust")

    # 检查Docker
    dockerfile = f"{project_dir}/Dockerfile"
    docker_compose = f"{project_dir}/docker-compose.yml"
    if os.path.exists(dockerfile) or os.path.exists(docker_compose):
        tech_stack["tools"].append("Docker")

    return tech_stack


def identify_key_files(project_dir):
    """
    识别关键文件

    Returns:
        [
            {
                "path": "src/App.js",
                "type": "entry_point",
                "description": "应用入口"
            },
            ...
        ]
    """

    key_files = []

    # 常见入口文件
    entry_files = [
        ("src/index.js", "frontend_entry", "前端入口"),
        ("src/main.js", "frontend_entry", "前端入口"),
        ("src/App.js", "app_component", "应用根组件"),
        ("app/main.py", "backend_entry", "后端入口"),
        ("main.py", "backend_entry", "后端入口"),
        ("server.js", "backend_entry", "后端服务器"),
    ]

    for file_path, file_type, description in entry_files:
        full_path = os.path.join(project_dir, file_path)
        if os.path.exists(full_path):
            key_files.append({
                "path": file_path,
                "type": file_type,
                "description": description
            })

    # 配置文件
    config_files = [
        ("package.json", "config", "Node包配置"),
        ("requirements.txt", "config", "Python依赖"),
        ("tsconfig.json", "config", "TypeScript配置"),
        ("docker-compose.yml", "config", "Docker编排"),
        (".env.example", "config", "环境变量示例"),
    ]

    for file_path, file_type, description in config_files:
        full_path = os.path.join(project_dir, file_path)
        if os.path.exists(full_path):
            key_files.append({
                "path": file_path,
                "type": file_type,
                "description": description
            })

    return key_files


def analyze_dependencies(project_dir):
    """
    分析项目依赖

    Returns:
        {
            "npm": {...},
            "pip": {...},
            ...
        }
    """

    dependencies = {}

    # NPM dependencies
    package_json = f"{project_dir}/package.json"
    if os.path.exists(package_json):
        with open(package_json, 'r', encoding='utf-8') as f:
            package_data = json.load(f)
            dependencies["npm"] = {
                "dependencies": package_data.get("dependencies", {}),
                "devDependencies": package_data.get("devDependencies", {}),
                "total": len(package_data.get("dependencies", {})) +
                        len(package_data.get("devDependencies", {}))
            }

    # Python dependencies
    requirements_txt = f"{project_dir}/requirements.txt"
    if os.path.exists(requirements_txt):
        with open(requirements_txt, 'r', encoding='utf-8') as f:
            reqs = [line.strip() for line in f if line.strip() and not line.startswith('#')]
            dependencies["pip"] = {
                "requirements": reqs,
                "total": len(reqs)
            }

    return dependencies


def calculate_project_metrics(project_dir):
    """
    计算项目统计指标

    Returns:
        {
            "files": 150,
            "lines": 12000,
            "size_mb": 5.2
        }
    """

    metrics = {
        "files": 0,
        "lines": 0,
        "size_bytes": 0
    }

    # 遍历项目文件（排除.git, node_modules等）
    exclude_dirs = {'.git', 'node_modules', '__pycache__', 'venv', 'env', 'dist', 'build'}

    for root, dirs, files in os.walk(project_dir):
        # 排除特定目录
        dirs[:] = [d for d in dirs if d not in exclude_dirs]

        for file in files:
            file_path = os.path.join(root, file)

            # 统计文件数
            metrics["files"] += 1

            # 统计文件大小
            try:
                metrics["size_bytes"] += os.path.getsize(file_path)
            except:
                pass

            # 统计代码行数（只统计代码文件）
            if file.endswith(('.py', '.js', '.jsx', '.ts', '.tsx', '.go', '.rs', '.java')):
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        metrics["lines"] += len(f.readlines())
                except:
                    pass

    metrics["size_mb"] = round(metrics["size_bytes"] / (1024 * 1024), 2)

    return metrics


def generate_analysis_markdown(name, url, owner, repo, project_dir, analysis):
    """生成项目分析报告"""

    md = f"# {name} - 项目分析\n\n"

    # 基本信息
    md += f"**GitHub**: [{owner}/{repo}]({url})\n\n"
    md += f"**克隆时间**: {datetime.now().strftime('%Y-%m-%d %H:%M')}\n\n"
    md += f"**本地路径**: `{project_dir}`\n\n"

    md += "---\n\n"

    # 项目类型
    md += "## 项目类型\n\n"
    md += f"**类型**: {analysis['structure']['type']}\n\n"

    # 技术栈
    md += "## 技术栈\n\n"

    tech = analysis['tech_stack']

    if tech['languages']:
        md += f"**语言**: {', '.join(tech['languages'])}\n\n"

    if tech['frameworks']:
        md += f"**框架**: {', '.join(tech['frameworks'])}\n\n"

    if tech['databases']:
        md += f"**数据库**: {', '.join(tech['databases'])}\n\n"

    if tech['tools']:
        md += f"**工具**: {', '.join(tech['tools'])}\n\n"

    # 目录结构
    md += "## 目录结构\n\n"
    md += "```\n"

    for dir_name, exists in analysis['structure']['directories'].items():
        if exists:
            md += f"✅ {dir_name}/\n"

    md += "```\n\n"

    # 关键文件
    if analysis['key_files']:
        md += "## 关键文件\n\n"

        for file_info in analysis['key_files']:
            md += f"- `{file_info['path']}` - {file_info['description']}\n"

        md += "\n"

    # 依赖分析
    md += "## 依赖分析\n\n"

    deps = analysis['dependencies']

    if 'npm' in deps:
        md += f"**NPM**: {deps['npm']['total']} 个包\n\n"

    if 'pip' in deps:
        md += f"**Python**: {deps['pip']['total']} 个包\n\n"

    # 项目指标
    metrics = analysis['metrics']
    md += "## 项目指标\n\n"
    md += f"- **文件数**: {metrics['files']}\n"
    md += f"- **代码行数**: {metrics['lines']:,}\n"
    md += f"- **项目大小**: {metrics['size_mb']} MB\n\n"

    # 使用建议
    md += "## 使用建议\n\n"
    md += "### 可参考的方面\n\n"
    md += "- [ ] 项目结构组织\n"
    md += "- [ ] 技术栈选型\n"
    md += "- [ ] 代码实现细节\n"
    md += "- [ ] 配置文件设置\n"
    md += "- [ ] 测试用例编写\n\n"

    md += "### 需要注意\n\n"
    md += "- ⚠️ 确认License允许商业使用\n"
    md += "- ⚠️ 检查依赖版本兼容性\n"
    md += "- ⚠️ 不要直接复制代码，理解后自己实现\n"
    md += "- ⚠️ 根据自己项目需求进行调整\n\n"

    return md


def generate_research_entry(name, url, analysis):
    """生成research.md条目"""

    md = f"### 参考项目: {name}\n\n"
    md += f"**GitHub**: {url}\n\n"

    tech = analysis['tech_stack']
    md += f"**技术栈**: {', '.join(tech['languages'] + tech['frameworks'])}\n\n"

    metrics = analysis['metrics']
    md += f"**规模**: {metrics['files']} 文件, {metrics['lines']:,} 行代码\n\n"

    md += f"**分析报告**: 见 `reference/{name}/ANALYSIS.md`\n\n"

    md += "---\n"

    return md


def display_project_summary(name, analysis):
    """显示项目摘要"""

    print(f"\n📊 项目摘要: {name}\n")

    print(f"  类型: {analysis['structure']['type']}")

    tech = analysis['tech_stack']
    if tech['languages']:
        print(f"  语言: {', '.join(tech['languages'])}")

    if tech['frameworks']:
        print(f"  框架: {', '.join(tech['frameworks'])}")

    metrics = analysis['metrics']
    print(f"\n  文件数: {metrics['files']}")
    print(f"  代码行: {metrics['lines']:,}")
    print(f"  大小: {metrics['size_mb']} MB")

    print(f"\n💡 查看完整分析: reference/{name}/ANALYSIS.md\n")
```

## 输出示例

### 控制台输出

```
📦 克隆参考项目: https://github.com/pmndrs/zustand
  Owner: pmndrs
  Repo: zustand

🔽 正在克隆...
  命令: git clone https://github.com/pmndrs/zustand --depth 1 ./docs/features/001-state-management/reference/zustand

✅ 克隆成功: ./docs/features/001-state-management/reference/zustand

🔍 分析项目结构...

✅ 分析报告已生成: ./docs/features/001-state-management/reference/zustand/ANALYSIS.md

✅ 已更新: ./docs/features/001-state-management/research.md

📊 项目摘要: zustand

  类型: library
  语言: JavaScript/TypeScript
  框架: React

  文件数: 156
  代码行: 4,230
  大小: 2.1 MB

💡 查看完整分析: reference/zustand/ANALYSIS.md
```

### ANALYSIS.md示例

```markdown
# zustand - 项目分析

**GitHub**: [pmndrs/zustand](https://github.com/pmndrs/zustand)

**克隆时间**: 2024-01-20 16:00

**本地路径**: `./docs/features/001-state-management/reference/zustand`

---

## 项目类型

**类型**: library

## 技术栈

**语言**: JavaScript/TypeScript

**框架**: React

**工具**: Docker

## 目录结构

```
✅ src/
✅ tests/
✅ docs/
✅ examples/
```

## 关键文件

- `src/index.ts` - 库入口
- `package.json` - Node包配置
- `tsconfig.json` - TypeScript配置

## 依赖分析

**NPM**: 15 个包

## 项目指标

- **文件数**: 156
- **代码行数**: 4,230
- **项目大小**: 2.1 MB

## 使用建议

### 可参考的方面

- [ ] 项目结构组织
- [ ] 技术栈选型
- [ ] 代码实现细节
- [ ] 配置文件设置
- [ ] 测试用例编写

### 需要注意

- ⚠️ 确认License允许商业使用
- ⚠️ 检查依赖版本兼容性
- ⚠️ 不要直接复制代码，理解后自己实现
- ⚠️ 根据自己项目需求进行调整
```

## 最佳实践

### 1. 选择性克隆

**使用浅克隆节省空间**:
```bash
# 只克隆最新commit
/clone-reference https://github.com/xxx/yyy --depth 1
```

**克隆特定分支**:
```bash
# 克隆开发分支查看最新功能
/clone-reference https://github.com/xxx/yyy --branch develop
```

### 2. 项目分析

克隆后应该:
1. ✅ 阅读README了解项目
2. ✅ 查看ANALYSIS.md了解结构
3. ✅ 检查关键文件的实现
4. ✅ 运行项目验证功能
5. ✅ 记录可借鉴的设计

### 3. 代码学习

**不要直接复制**:
- ❌ 直接复制粘贴代码
- ✅ 理解设计思路
- ✅ 根据需求改写
- ✅ 保持代码风格一致

**关注点**:
- 项目架构设计
- 代码组织方式
- 最佳实践应用
- 测试用例编写
- 错误处理方式

### 4. License检查

克隆项目后务必检查License:
- MIT/Apache 2.0: ✅ 可商用
- GPL: ⚠️ 需要开源
- 无License: ❌ 不能使用

## 与其他工具配合

### 1. 配合 github-search

```bash
# 先搜索找到优质项目
/github-search "react state management" --min-stars 1000

# 克隆评分最高的项目
/clone-reference https://github.com/pmndrs/zustand
```

### 2. 配合 minimal-demo

```bash
# 克隆参考项目
/clone-reference https://github.com/xxx/yyy

# 基于参考项目创建最小化验证
/minimal-demo --type frontend --objective "验证zustand状态管理"
```

### 3. 配合 web-research

```bash
# 先web搜索了解方案
/web-research "React状态管理 最佳实践"

# 再克隆具体项目深入学习
/clone-reference https://github.com/pmndrs/zustand
```

## 注意事项

### 1. 磁盘空间

- 克隆大项目前检查磁盘空间
- 使用 `--depth 1` 浅克隆节省空间
- 分析完成后可以删除 `.git` 目录

### 2. 网络问题

**GitHub访问慢**:
```bash
# 使用镜像加速
git config --global url."https://ghproxy.com/https://github.com".insteadOf "https://github.com"
```

### 3. 项目更新

克隆的是快照，不会自动更新:
- 如需最新代码，重新克隆
- 或进入目录手动 `git pull`

### 4. 安全性

- 不要运行不信任项目的脚本
- 检查package.json的scripts
- 注意潜在的安全漏洞

---

**用于**: Plan探索模式（参考项目克隆）
**输出**: feature/reference/[项目名]/ + ANALYSIS.md + 更新research.md
**可被其他skills调用**: 是
**依赖**: Git命令行工具
**版本**: 1.0
**最后更新**: 2026-01-20
