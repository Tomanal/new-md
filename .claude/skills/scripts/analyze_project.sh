#!/bin/bash
# 项目深度分析脚本 - 用于半成品项目完全梳理
# 帮助LLM全面了解项目结构、代码量、技术栈、潜在问题

set -e

PROJECT_ROOT="${1:-.}"
OUTPUT_DIR="${2:-./project_analysis}"

mkdir -p "$OUTPUT_DIR"

echo "🔍 开始项目深度分析..."
echo "📁 项目路径: $PROJECT_ROOT"
echo "📊 输出目录: $OUTPUT_DIR"
echo ""

# ============================================
# 1. 项目概览
# ============================================

echo "1️⃣ 分析项目概览..."

cat > "$OUTPUT_DIR/01_project_overview.md" << 'EOF'
# 项目概览

**生成时间**: $(date '+%Y-%m-%d %H:%M:%S')
**项目路径**: $PROJECT_ROOT

## 目录结构

```
EOF

# 生成目录树（排除node_modules等）
tree -L 3 -I 'node_modules|__pycache__|.git|venv|env|dist|build|.next|.vscode' "$PROJECT_ROOT" >> "$OUTPUT_DIR/01_project_overview.md" 2>/dev/null || \
find "$PROJECT_ROOT" -maxdepth 3 -type d ! -path '*/node_modules/*' ! -path '*/__pycache__/*' ! -path '*/.git/*' ! -path '*/venv/*' ! -path '*/dist/*' ! -path '*/build/*' | head -100 >> "$OUTPUT_DIR/01_project_overview.md"

cat >> "$OUTPUT_DIR/01_project_overview.md" << 'EOF'
```

## Git状态

EOF

cd "$PROJECT_ROOT"
if [ -d ".git" ]; then
    echo "**当前分支**: $(git branch --show-current 2>/dev/null || echo 'unknown')" >> "$OUTPUT_DIR/01_project_overview.md"
    echo "**最近commit**: $(git log -1 --oneline 2>/dev/null || echo 'none')" >> "$OUTPUT_DIR/01_project_overview.md"
    echo "**未提交变更**: $(git status --short 2>/dev/null | wc -l) 个文件" >> "$OUTPUT_DIR/01_project_overview.md"
else
    echo "**Git**: 未初始化" >> "$OUTPUT_DIR/01_project_overview.md"
fi

echo "✅ 项目概览完成"

# ============================================
# 2. 技术栈检测
# ============================================

echo "2️⃣ 检测技术栈..."

cat > "$OUTPUT_DIR/02_tech_stack.md" << 'EOF'
# 技术栈检测

## 前端

EOF

# 检测前端
if [ -f "$PROJECT_ROOT/package.json" ]; then
    echo "### package.json" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "\`\`\`json" >> "$OUTPUT_DIR/02_tech_stack.md"
    head -50 "$PROJECT_ROOT/package.json" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "" >> "$OUTPUT_DIR/02_tech_stack.md"

    echo "### 检测到的框架" >> "$OUTPUT_DIR/02_tech_stack.md"
    grep -o '"react"\|"vue"\|"angular"\|"next"\|"svelte"' "$PROJECT_ROOT/package.json" 2>/dev/null >> "$OUTPUT_DIR/02_tech_stack.md" || echo "未检测到主流框架" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "" >> "$OUTPUT_DIR/02_tech_stack.md"
else
    echo "**未发现**: package.json" >> "$OUTPUT_DIR/02_tech_stack.md"
fi

cat >> "$OUTPUT_DIR/02_tech_stack.md" << 'EOF'

## 后端

EOF

# 检测Python后端
if [ -f "$PROJECT_ROOT/requirements.txt" ]; then
    echo "### requirements.txt" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/02_tech_stack.md"
    head -50 "$PROJECT_ROOT/requirements.txt" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "" >> "$OUTPUT_DIR/02_tech_stack.md"

    echo "### 检测到的框架" >> "$OUTPUT_DIR/02_tech_stack.md"
    grep -i "fastapi\|django\|flask" "$PROJECT_ROOT/requirements.txt" >> "$OUTPUT_DIR/02_tech_stack.md" || echo "未检测到主流框架" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "" >> "$OUTPUT_DIR/02_tech_stack.md"
fi

# 检测Go
if [ -f "$PROJECT_ROOT/go.mod" ]; then
    echo "### go.mod" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/02_tech_stack.md"
    head -20 "$PROJECT_ROOT/go.mod" >> "$OUTPUT_DIR/02_tech_stack.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/02_tech_stack.md"
fi

cat >> "$OUTPUT_DIR/02_tech_stack.md" << 'EOF'

## 数据库

EOF

# 检测数据库
if [ -f "$PROJECT_ROOT/docker-compose.yml" ]; then
    echo "### docker-compose.yml" >> "$OUTPUT_DIR/02_tech_stack.md"
    grep -A 5 "postgres\|mysql\|mongodb\|redis" "$PROJECT_ROOT/docker-compose.yml" >> "$OUTPUT_DIR/02_tech_stack.md" 2>/dev/null || echo "未检测到数据库配置" >> "$OUTPUT_DIR/02_tech_stack.md"
fi

echo "✅ 技术栈检测完成"

# ============================================
# 3. 代码统计
# ============================================

echo "3️⃣ 统计代码..."

cat > "$OUTPUT_DIR/03_code_statistics.md" << 'EOF'
# 代码统计

EOF

# 前端代码统计
if [ -d "$PROJECT_ROOT/frontend" ] || [ -d "$PROJECT_ROOT/src" ]; then
    echo "## 前端代码" >> "$OUTPUT_DIR/03_code_statistics.md"
    echo "" >> "$OUTPUT_DIR/03_code_statistics.md"

    FRONTEND_DIR="${PROJECT_ROOT}/frontend/src"
    [ ! -d "$FRONTEND_DIR" ] && FRONTEND_DIR="${PROJECT_ROOT}/src"

    if [ -d "$FRONTEND_DIR" ]; then
        echo "**目录**: $FRONTEND_DIR" >> "$OUTPUT_DIR/03_code_statistics.md"
        echo "" >> "$OUTPUT_DIR/03_code_statistics.md"

        # 统计文件数
        JS_COUNT=$(find "$FRONTEND_DIR" -name "*.js" -o -name "*.jsx" | wc -l)
        TS_COUNT=$(find "$FRONTEND_DIR" -name "*.ts" -o -name "*.tsx" | wc -l)
        CSS_COUNT=$(find "$FRONTEND_DIR" -name "*.css" -o -name "*.scss" -o -name "*.less" | wc -l)

        echo "- JavaScript文件: $JS_COUNT" >> "$OUTPUT_DIR/03_code_statistics.md"
        echo "- TypeScript文件: $TS_COUNT" >> "$OUTPUT_DIR/03_code_statistics.md"
        echo "- 样式文件: $CSS_COUNT" >> "$OUTPUT_DIR/03_code_statistics.md"

        # 统计代码行数
        LINES=$(find "$FRONTEND_DIR" \( -name "*.js" -o -name "*.jsx" -o -name "*.ts" -o -name "*.tsx" \) -exec wc -l {} + 2>/dev/null | tail -1 | awk '{print $1}')
        echo "- 总代码行数: ${LINES:-0}" >> "$OUTPUT_DIR/03_code_statistics.md"
        echo "" >> "$OUTPUT_DIR/03_code_statistics.md"
    fi
fi

# 后端代码统计
if [ -d "$PROJECT_ROOT/backend" ]; then
    echo "## 后端代码" >> "$OUTPUT_DIR/03_code_statistics.md"
    echo "" >> "$OUTPUT_DIR/03_code_statistics.md"

    BACKEND_DIR="${PROJECT_ROOT}/backend"

    echo "**目录**: $BACKEND_DIR" >> "$OUTPUT_DIR/03_code_statistics.md"
    echo "" >> "$OUTPUT_DIR/03_code_statistics.md"

    # Python统计
    PY_COUNT=$(find "$BACKEND_DIR" -name "*.py" | wc -l)
    echo "- Python文件: $PY_COUNT" >> "$OUTPUT_DIR/03_code_statistics.md"

    PY_LINES=$(find "$BACKEND_DIR" -name "*.py" -exec wc -l {} + 2>/dev/null | tail -1 | awk '{print $1}')
    echo "- 总代码行数: ${PY_LINES:-0}" >> "$OUTPUT_DIR/03_code_statistics.md"
    echo "" >> "$OUTPUT_DIR/03_code_statistics.md"
fi

echo "✅ 代码统计完成"

# ============================================
# 4. 前端结构分析
# ============================================

echo "4️⃣ 分析前端结构..."

cat > "$OUTPUT_DIR/04_frontend_structure.md" << 'EOF'
# 前端结构分析

EOF

FRONTEND_SRC="${PROJECT_ROOT}/frontend/src"
[ ! -d "$FRONTEND_SRC" ] && FRONTEND_SRC="${PROJECT_ROOT}/src"

if [ -d "$FRONTEND_SRC" ]; then
    echo "## 目录结构" >> "$OUTPUT_DIR/04_frontend_structure.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/04_frontend_structure.md"
    tree -L 3 -I 'node_modules' "$FRONTEND_SRC" 2>/dev/null >> "$OUTPUT_DIR/04_frontend_structure.md" || \
    find "$FRONTEND_SRC" -maxdepth 3 -type d >> "$OUTPUT_DIR/04_frontend_structure.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/04_frontend_structure.md"
    echo "" >> "$OUTPUT_DIR/04_frontend_structure.md"

    # 列出所有组件
    echo "## 组件列表" >> "$OUTPUT_DIR/04_frontend_structure.md"
    echo "" >> "$OUTPUT_DIR/04_frontend_structure.md"

    find "$FRONTEND_SRC" \( -name "*.jsx" -o -name "*.tsx" \) -type f | while read file; do
        relative_path="${file#$FRONTEND_SRC/}"
        component_name=$(basename "$file" | sed 's/\.[jt]sx$//')

        # 检查是否有对应的css文件
        css_file="${file%.*}.css"
        has_css="❌"
        [ -f "$css_file" ] && has_css="✅"

        echo "- \`$relative_path\` (CSS: $has_css)" >> "$OUTPUT_DIR/04_frontend_structure.md"
    done

    echo "" >> "$OUTPUT_DIR/04_frontend_structure.md"

    # 列出所有页面/路由
    echo "## 页面/路由" >> "$OUTPUT_DIR/04_frontend_structure.md"
    echo "" >> "$OUTPUT_DIR/04_frontend_structure.md"

    if [ -d "$FRONTEND_SRC/pages" ]; then
        echo "**Pages目录**:" >> "$OUTPUT_DIR/04_frontend_structure.md"
        find "$FRONTEND_SRC/pages" -type f \( -name "*.jsx" -o -name "*.tsx" -o -name "*.js" -o -name "*.ts" \) | sed "s|$FRONTEND_SRC/pages/|  - |" >> "$OUTPUT_DIR/04_frontend_structure.md"
    fi

    if [ -f "$FRONTEND_SRC/App.js" ] || [ -f "$FRONTEND_SRC/App.jsx" ] || [ -f "$FRONTEND_SRC/App.tsx" ]; then
        echo "" >> "$OUTPUT_DIR/04_frontend_structure.md"
        echo "**路由定义** (从App.*提取):" >> "$OUTPUT_DIR/04_frontend_structure.md"
        grep -n "Route\|path=" "$FRONTEND_SRC/App."* 2>/dev/null | head -30 >> "$OUTPUT_DIR/04_frontend_structure.md" || echo "  未找到路由定义" >> "$OUTPUT_DIR/04_frontend_structure.md"
    fi
else
    echo "**未发现前端源码目录**" >> "$OUTPUT_DIR/04_frontend_structure.md"
fi

echo "✅ 前端结构分析完成"

# ============================================
# 5. 后端结构分析
# ============================================

echo "5️⃣ 分析后端结构..."

cat > "$OUTPUT_DIR/05_backend_structure.md" << 'EOF'
# 后端结构分析

EOF

if [ -d "$PROJECT_ROOT/backend" ]; then
    echo "## 目录结构" >> "$OUTPUT_DIR/05_backend_structure.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/05_backend_structure.md"
    tree -L 3 -I '__pycache__|*.pyc' "$PROJECT_ROOT/backend" 2>/dev/null >> "$OUTPUT_DIR/05_backend_structure.md" || \
    find "$PROJECT_ROOT/backend" -maxdepth 3 -type d ! -path '*/__pycache__/*' >> "$OUTPUT_DIR/05_backend_structure.md"
    echo "\`\`\`" >> "$OUTPUT_DIR/05_backend_structure.md"
    echo "" >> "$OUTPUT_DIR/05_backend_structure.md"

    # API路由分析
    echo "## API路由" >> "$OUTPUT_DIR/05_backend_structure.md"
    echo "" >> "$OUTPUT_DIR/05_backend_structure.md"

    find "$PROJECT_ROOT/backend" -name "*.py" -path "*/router*" -o -name "*.py" -path "*/api/*" | while read file; do
        echo "### $(basename $file)" >> "$OUTPUT_DIR/05_backend_structure.md"
        echo "\`\`\`python" >> "$OUTPUT_DIR/05_backend_structure.md"
        grep -n "@.*\(get\|post\|put\|delete\|patch\)" "$file" 2>/dev/null | head -20 >> "$OUTPUT_DIR/05_backend_structure.md"
        echo "\`\`\`" >> "$OUTPUT_DIR/05_backend_structure.md"
        echo "" >> "$OUTPUT_DIR/05_backend_structure.md"
    done

    # 数据模型分析
    echo "## 数据模型" >> "$OUTPUT_DIR/05_backend_structure.md"
    echo "" >> "$OUTPUT_DIR/05_backend_structure.md"

    find "$PROJECT_ROOT/backend" -name "*.py" -path "*/models/*" | while read file; do
        model_name=$(basename "$file" .py)
        echo "- \`$model_name\`" >> "$OUTPUT_DIR/05_backend_structure.md"
        grep -n "class.*\(Base\|Model\)" "$file" 2>/dev/null | head -5 >> "$OUTPUT_DIR/05_backend_structure.md"
    done
else
    echo "**未发现后端目录**" >> "$OUTPUT_DIR/05_backend_structure.md"
fi

echo "✅ 后端结构分析完成"

# ============================================
# 6. 潜在问题检测
# ============================================

echo "6️⃣ 检测潜在问题..."

cat > "$OUTPUT_DIR/06_potential_issues.md" << 'EOF'
# 潜在问题检测

EOF

# 检测可能的旧代码/无用文件
echo "## 可疑的旧文件" >> "$OUTPUT_DIR/06_potential_issues.md"
echo "" >> "$OUTPUT_DIR/06_potential_issues.md"

# 查找.old, .backup, .bak文件
OLD_FILES=$(find "$PROJECT_ROOT" -type f \( -name "*.old" -o -name "*.backup" -o -name "*.bak" -o -name "*_old.*" -o -name "*-old.*" \) ! -path '*/node_modules/*' ! -path '*/.git/*' 2>/dev/null)

if [ -n "$OLD_FILES" ]; then
    echo "**找到旧文件备份**:" >> "$OUTPUT_DIR/06_potential_issues.md"
    echo "$OLD_FILES" | while read file; do
        echo "- $file" >> "$OUTPUT_DIR/06_potential_issues.md"
    done
else
    echo "✅ 未发现明显的旧文件备份" >> "$OUTPUT_DIR/06_potential_issues.md"
fi

echo "" >> "$OUTPUT_DIR/06_potential_issues.md"

# 检测大文件
echo "## 大文件 (>1MB)" >> "$OUTPUT_DIR/06_potential_issues.md"
echo "" >> "$OUTPUT_DIR/06_potential_issues.md"

LARGE_FILES=$(find "$PROJECT_ROOT" -type f -size +1M ! -path '*/node_modules/*' ! -path '*/.git/*' ! -path '*/dist/*' ! -path '*/build/*' 2>/dev/null)

if [ -n "$LARGE_FILES" ]; then
    echo "$LARGE_FILES" | while read file; do
        size=$(du -h "$file" 2>/dev/null | cut -f1)
        echo "- $file ($size)" >> "$OUTPUT_DIR/06_potential_issues.md"
    done
else
    echo "✅ 未发现大文件" >> "$OUTPUT_DIR/06_potential_issues.md"
fi

echo "" >> "$OUTPUT_DIR/06_potential_issues.md"

# 检测TODO和FIXME
echo "## TODO/FIXME标记" >> "$OUTPUT_DIR/06_potential_issues.md"
echo "" >> "$OUTPUT_DIR/06_potential_issues.md"

TODO_COUNT=$(grep -r "TODO\|FIXME" "$PROJECT_ROOT" --include="*.js" --include="*.jsx" --include="*.ts" --include="*.tsx" --include="*.py" 2>/dev/null | wc -l)
echo "**发现**: $TODO_COUNT 处TODO/FIXME标记" >> "$OUTPUT_DIR/06_potential_issues.md"
echo "" >> "$OUTPUT_DIR/06_potential_issues.md"

grep -rn "TODO\|FIXME" "$PROJECT_ROOT" --include="*.js" --include="*.jsx" --include="*.ts" --include="*.tsx" --include="*.py" 2>/dev/null | head -20 >> "$OUTPUT_DIR/06_potential_issues.md"

echo "✅ 潜在问题检测完成"

# ============================================
# 7. 生成总结
# ============================================

echo "7️⃣ 生成分析总结..."

cat > "$OUTPUT_DIR/00_SUMMARY.md" << 'EOF'
# 项目分析总结

**生成时间**: $(date '+%Y-%m-%d %H:%M:%S')

## 快速索引

1. [项目概览](./01_project_overview.md) - 目录结构、Git状态
2. [技术栈检测](./02_tech_stack.md) - 前后端框架、数据库
3. [代码统计](./03_code_statistics.md) - 文件数、代码行数
4. [前端结构](./04_frontend_structure.md) - 组件、路由、页面
5. [后端结构](./05_backend_structure.md) - API、模型、服务
6. [潜在问题](./06_potential_issues.md) - 旧文件、大文件、TODO

## 使用建议

1. **首先阅读**: 00_SUMMARY.md (本文件)
2. **了解结构**: 01_project_overview.md
3. **掌握技术**: 02_tech_stack.md
4. **深入前端**: 04_frontend_structure.md
5. **深入后端**: 05_backend_structure.md
6. **关注问题**: 06_potential_issues.md

## LLM阅读顺序

对于AI终端，建议按以下顺序读取：

```
00_SUMMARY.md → 01_project_overview.md → 02_tech_stack.md
  ↓
需要了解前端? → 04_frontend_structure.md
需要了解后端? → 05_backend_structure.md
  ↓
03_code_statistics.md (了解代码量)
06_potential_issues.md (发现需要清理的代码)
```

EOF

echo "✅ 分析总结完成"

# ============================================
# 完成
# ============================================

echo ""
echo "✅ 项目分析完成！"
echo ""
echo "📊 分析报告已生成到: $OUTPUT_DIR"
echo ""
echo "📖 查看总结:"
echo "   cat $OUTPUT_DIR/00_SUMMARY.md"
echo ""
echo "💡 建议LLM按顺序阅读："
echo "   1. 00_SUMMARY.md - 快速了解"
echo "   2. 01_project_overview.md - 项目结构"
echo "   3. 02_tech_stack.md - 技术栈"
echo "   4. 04_frontend_structure.md / 05_backend_structure.md - 代码结构"
echo "   5. 06_potential_issues.md - 潜在问题"
