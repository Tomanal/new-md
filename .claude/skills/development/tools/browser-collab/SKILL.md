---
name: browser-collab
description: 浏览器协作Plan工具 - 通过Google MCP控制浏览器向多个AI (Kimi/Gemini/GPT) 发送消息收集规划建议
category: Planning
tags: [planning, collaboration, browser, mcp, ai-platforms]
---

# Browser Collab - 浏览器协作Plan工具

## 概述

浏览器协作Plan工具利用Google MCP（Model Context Protocol）控制浏览器，自动向多个AI平台（Kimi、Gemini、GPT）发送Plan请求，收集不同AI的规划建议，帮助Designer做出更全面的决策。

## 核心功能

- 🌐 **MCP浏览器控制**: 通过Google MCP控制Chrome浏览器
- 📤 **自动消息发送**: 向Kimi、Gemini、GPT发送相同的Plan请求
- 📥 **建议收集**: 收集各个AI的规划建议
- 📊 **结果对比**: 生成多平台建议对比报告
- 💾 **建议归档**: 保存所有AI的建议供参考

## 使用场景

- ✅ Plan阶段需要多方意见
- ✅ 技术选型决策不确定
- ✅ 架构设计需要多角度参考
- ✅ 复杂功能需要多个AI的见解

## 前置条件

```bash
# 1. 安装Google MCP
npm install @google/model-context-protocol

# 2. Chrome浏览器已安装
which google-chrome

# 3. 配置MCP连接
# 编辑 ~/.mcp/config.json

# 4. AI平台账号
# - Kimi账号
# - Gemini账号
# - GPT账号
```

## 调用方式

### 从Plan Skill调用

```bash
# 在plan过程中调用
/plan "实现智能推荐系统"

# Plan skill会在需要时自动调用browser-collab
```

### 独立调用

```bash
# 指定plan文件
/browser-collab --plan docs/features/006-ai-recommendation/plan.md

# 指定自定义问题
/browser-collab --question "如何实现高性能推荐系统？"

# 指定AI平台
/browser-collab --platforms kimi,gemini,gpt

# 只使用部分平台
/browser-collab --platforms kimi,gemini
```

## 完整工作流

### Step 1: 初始化MCP连接

```python
def initialize_mcp_connection():
    """
    初始化Google MCP连接

    连接到Chrome浏览器并准备控制
    """

    print("🌐 Step 1: 初始化MCP连接")

    # 启动MCP客户端
    from google.mcp import MCPClient

    client = MCPClient(
        browser="chrome",
        headless=False  # 显示浏览器，让用户可以手动登录
    )

    # 连接到浏览器
    client.connect()

    print("✅ MCP已连接到Chrome浏览器")

    return client


def check_mcp_availability():
    """检查MCP是否可用"""

    try:
        import google.mcp
        return True
    except ImportError:
        print("❌ Google MCP未安装")
        print("请运行: npm install @google/model-context-protocol")
        return False
```

### Step 2: 打开AI平台并提示用户登录

```python
def open_ai_platforms(mcp_client, platforms):
    """
    打开AI平台网站并提示用户登录

    用户需要手动登录每个平台
    """

    print("🌐 Step 2: 打开AI平台")

    platform_urls = {
        "kimi": "https://kimi.moonshot.cn/",
        "gemini": "https://gemini.google.com/",
        "gpt": "https://chat.openai.com/"
    }

    tabs = {}

    for platform in platforms:
        if platform not in platform_urls:
            print(f"⚠️  未知平台: {platform}")
            continue

        url = platform_urls[platform]

        print(f"📂 打开 {platform}: {url}")

        # 打开新标签页
        tab = mcp_client.new_tab(url)
        tabs[platform] = tab

        print(f"✅ {platform} 已打开")

    print("")
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print("⚠️  请在浏览器中手动登录每个AI平台")
    print("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
    print("")
    print("登录说明:")
    for platform in platforms:
        print(f"  - {platform}: {platform_urls[platform]}")
    print("")

    input("登录完成后，按Enter继续...")

    print("✅ 用户确认已登录")

    return tabs
```

### Step 3: 构建Plan请求消息

```python
def build_plan_request_message(plan_context):
    """
    构建发送给AI的Plan请求消息

    根据plan上下文生成统一的请求消息
    """

    print("📝 Step 3: 构建Plan请求消息")

    # 从plan上下文提取关键信息
    feature_name = plan_context.get("feature_name", "未命名功能")
    requirements = plan_context.get("requirements", "")
    tech_stack = plan_context.get("tech_stack", "")
    constraints = plan_context.get("constraints", "")

    # 构建消息
    message = f"""请帮我设计一个功能的实施计划：

## 功能名称
{feature_name}

## 需求描述
{requirements}

## 技术栈要求
{tech_stack}

## 约束条件
{constraints}

请提供：
1. 整体架构设计
2. 技术选型建议（包括理由）
3. 实施步骤分解
4. 潜在风险识别
5. 测试策略

请给出详细且可执行的plan。
"""

    print(f"消息长度: {len(message)} 字符")

    return message


def load_plan_context(plan_file=None, custom_question=None):
    """加载plan上下文"""

    if custom_question:
        # 使用自定义问题
        return {
            "feature_name": "自定义咨询",
            "requirements": custom_question,
            "tech_stack": "",
            "constraints": ""
        }

    if plan_file:
        # 从plan文件提取
        plan_content = read_file(plan_file)
        return extract_plan_context_from_file(plan_content)

    # 交互式输入
    return interactive_plan_context_input()


def extract_plan_context_from_file(plan_content):
    """从plan文件提取上下文"""

    context = {}

    # 提取功能名称
    title_match = re.search(r'^# (.+)$', plan_content, re.MULTILINE)
    if title_match:
        context["feature_name"] = title_match.group(1)

    # 提取需求描述
    req_match = re.search(
        r'## 功能概述\n\n(.+?)(?=\n## |\Z)',
        plan_content,
        re.DOTALL
    )
    if req_match:
        context["requirements"] = req_match.group(1).strip()

    # 提取技术栈
    tech_match = re.search(
        r'## 技术栈\n\n(.+?)(?=\n## |\Z)',
        plan_content,
        re.DOTALL
    )
    if tech_match:
        context["tech_stack"] = tech_match.group(1).strip()

    # 提取约束条件
    constraint_match = re.search(
        r'## 约束条件\n\n(.+?)(?=\n## |\Z)',
        plan_content,
        re.DOTALL
    )
    if constraint_match:
        context["constraints"] = constraint_match.group(1).strip()

    return context
```

### Step 4: 向每个AI平台发送消息

```python
def send_message_to_platforms(mcp_client, tabs, message):
    """
    向每个AI平台发送消息

    自动输入消息并发送
    """

    print("📤 Step 4: 向AI平台发送消息")

    sent_status = {}

    for platform, tab in tabs.items():
        print(f"\n📤 向 {platform} 发送消息...")

        try:
            # 切换到对应标签页
            mcp_client.switch_to_tab(tab)

            # 查找输入框（不同平台选择器不同）
            input_selector = get_input_selector(platform)

            # 等待输入框加载
            mcp_client.wait_for_element(input_selector, timeout=10)

            # 输入消息
            mcp_client.type_text(input_selector, message)

            # 查找发送按钮
            send_button_selector = get_send_button_selector(platform)

            # 点击发送
            mcp_client.click(send_button_selector)

            print(f"✅ 消息已发送到 {platform}")
            sent_status[platform] = True

        except Exception as e:
            print(f"❌ 发送到 {platform} 失败: {e}")
            sent_status[platform] = False

    print("")
    print(f"发送结果: {sum(sent_status.values())}/{len(tabs)} 成功")

    return sent_status


def get_input_selector(platform):
    """获取平台输入框选择器"""

    selectors = {
        "kimi": 'textarea[placeholder*="输入"]',
        "gemini": 'div[contenteditable="true"]',
        "gpt": 'textarea[placeholder*="Send a message"]'
    }

    return selectors.get(platform, 'textarea')


def get_send_button_selector(platform):
    """获取平台发送按钮选择器"""

    selectors = {
        "kimi": 'button[type="submit"]',
        "gemini": 'button[aria-label*="Send"]',
        "gpt": 'button[data-testid="send-button"]'
    }

    return selectors.get(platform, 'button[type="submit"]')
```

### Step 5: 等待AI回复

```python
def wait_for_ai_responses(mcp_client, tabs, timeout=300):
    """
    等待AI回复

    监控每个平台的回复状态
    """

    print("⏳ Step 5: 等待AI回复")
    print(f"超时时间: {timeout} 秒")

    responses = {}
    start_time = time.time()

    while time.time() - start_time < timeout:
        for platform, tab in tabs.items():
            if platform in responses:
                continue  # 已获取回复，跳过

            # 切换到标签页
            mcp_client.switch_to_tab(tab)

            # 检查是否有新回复
            response_text = get_latest_response(mcp_client, platform)

            if response_text:
                print(f"✅ 收到 {platform} 的回复")
                responses[platform] = {
                    "text": response_text,
                    "timestamp": datetime.now().isoformat()
                }

        # 检查是否全部收到
        if len(responses) == len(tabs):
            print("\n✅ 所有AI已回复")
            break

        # 等待一会再检查
        time.sleep(5)

    # 超时处理
    if len(responses) < len(tabs):
        missing = [p for p in tabs.keys() if p not in responses]
        print(f"\n⚠️  部分AI未及时回复: {', '.join(missing)}")

    return responses


def get_latest_response(mcp_client, platform):
    """获取平台最新回复"""

    # 不同平台的回复选择器
    response_selectors = {
        "kimi": '.message-content.assistant',
        "gemini": '.model-response',
        "gpt": '.markdown.prose'
    }

    selector = response_selectors.get(platform)

    try:
        # 查找回复元素
        elements = mcp_client.find_elements(selector)

        if elements:
            # 获取最后一个回复
            last_response = elements[-1]
            text = mcp_client.get_text(last_response)

            # 检查回复是否完整（不含加载标识）
            if is_response_complete(text, platform):
                return text

    except:
        pass

    return None


def is_response_complete(text, platform):
    """检查回复是否完整"""

    # 检查是否包含"正在生成"等标识
    loading_indicators = ["正在生成", "Generating", "..."]

    for indicator in loading_indicators:
        if indicator in text[-50:]:  # 检查末尾
            return False

    # 检查长度（太短可能未完成）
    if len(text) < 100:
        return False

    return True
```

### Step 6: 收集并保存建议

```python
def collect_and_save_suggestions(responses, plan_context, output_dir):
    """
    收集并保存AI建议

    生成对比报告
    """

    print("📊 Step 6: 收集并保存建议")

    os.makedirs(output_dir, exist_ok=True)

    # 1. 保存各平台原始建议
    for platform, response_data in responses.items():
        platform_file = f"{output_dir}/{platform}_suggestion.md"

        content = f"""# {platform.upper()} 建议

**查询时间**: {response_data['timestamp']}
**功能**: {plan_context['feature_name']}

## 建议内容

{response_data['text']}
"""

        write_file(platform_file, content)
        print(f"✅ 已保存 {platform} 建议")

    # 2. 生成对比报告
    comparison_report = generate_comparison_report(responses, plan_context)

    comparison_file = f"{output_dir}/comparison_report.md"
    write_file(comparison_file, comparison_report)

    print(f"✅ 已生成对比报告: {comparison_file}")

    # 3. 保存JSON格式（供程序读取）
    json_data = {
        "plan_context": plan_context,
        "responses": responses,
        "collected_at": datetime.now().isoformat()
    }

    json_file = f"{output_dir}/suggestions.json"
    save_json(json_file, json_data)

    print(f"✅ 已保存JSON数据: {json_file}")

    return comparison_file


def generate_comparison_report(responses, plan_context):
    """生成AI建议对比报告"""

    report = f"""# AI协作Plan建议对比报告

**功能**: {plan_context['feature_name']}
**生成时间**: {datetime.now().strftime('%Y-%m-%d %H:%M')}
**参与AI**: {', '.join(responses.keys())}

## 功能需求

{plan_context['requirements']}

## 各AI建议概览

"""

    for platform, response_data in responses.items():
        report += f"""
### {platform.upper()}

**建议长度**: {len(response_data['text'])} 字符

**核心观点**:
{extract_key_points(response_data['text'])}

---
"""

    report += """

## 建议对比分析

### 架构设计

"""

    # 提取各AI的架构建议
    for platform, response_data in responses.items():
        arch = extract_architecture_suggestion(response_data['text'])
        report += f"- **{platform}**: {arch}\n"

    report += """

### 技术选型

"""

    # 提取技术选型
    for platform, response_data in responses.items():
        tech = extract_tech_stack_suggestion(response_data['text'])
        report += f"- **{platform}**: {tech}\n"

    report += """

### 风险识别

"""

    # 提取风险识别
    for platform, response_data in responses.items():
        risks = extract_risks(response_data['text'])
        if risks:
            report += f"- **{platform}**: {risks}\n"

    report += """

## 综合建议

基于以上多个AI的建议，Designer可以参考以下综合方案：

（需要Designer人工分析和决策）

## 详细建议

"""

    for platform in responses.keys():
        report += f"- [{platform}建议详情](./{platform}_suggestion.md)\n"

    report += """

---

**使用说明**: 此报告由browser-collab自动生成，供Plan阶段参考。
"""

    return report


def extract_key_points(text):
    """提取文本核心观点（前500字）"""
    return text[:500] + "..." if len(text) > 500 else text


def extract_architecture_suggestion(text):
    """提取架构建议（简化版）"""
    # 简单实现：查找"架构"相关段落
    arch_keywords = ["架构", "architecture", "设计模式"]
    # ... 实现提取逻辑
    return "（需实现提取逻辑）"


def extract_tech_stack_suggestion(text):
    """提取技术栈建议"""
    # 类似上面的提取逻辑
    return "（需实现提取逻辑）"


def extract_risks(text):
    """提取风险识别"""
    # 类似上面的提取逻辑
    return "（需实现提取逻辑）"
```

### Step 7: 展示结果

```bash
echo "✅ Browser Collab完成"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "收集到 ${#responses[@]} 个AI的建议"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "产出:"
echo "  - 对比报告: $output_dir/comparison_report.md"
for platform in "${!responses[@]}"; do
    echo "  - ${platform}建议: $output_dir/${platform}_suggestion.md"
done
echo ""
echo "下一步:"
echo "  - 查看对比报告分析各AI建议"
echo "  - 基于建议完善plan"
```

## 产出文档结构

```
docs/features/{id}-{name}/browser-collab/
├── comparison_report.md      # 对比报告
├── kimi_suggestion.md         # Kimi建议
├── gemini_suggestion.md       # Gemini建议
├── gpt_suggestion.md          # GPT建议
└── suggestions.json           # JSON数据
```

## 核心脚本

### `scripts/browser_mcp.py`

```python
#!/usr/bin/env python3
"""
浏览器MCP控制主脚本
"""

def main():
    parser = argparse.ArgumentParser(description="浏览器协作Plan")
    parser.add_argument("--plan", help="Plan文件路径")
    parser.add_argument("--question", help="自定义问题")
    parser.add_argument("--platforms", default="kimi,gemini,gpt", help="AI平台（逗号分隔）")
    parser.add_argument("--output", help="输出目录")

    args = parser.parse_args()

    # Step 1: 检查MCP可用性
    if not check_mcp_availability():
        sys.exit(1)

    # Step 2: 初始化MCP
    mcp_client = initialize_mcp_connection()

    # Step 3: 打开AI平台
    platforms = args.platforms.split(",")
    tabs = open_ai_platforms(mcp_client, platforms)

    # Step 4: 加载plan上下文
    plan_context = load_plan_context(args.plan, args.question)

    # Step 5: 构建消息
    message = build_plan_request_message(plan_context)

    # Step 6: 发送消息
    send_message_to_platforms(mcp_client, tabs, message)

    # Step 7: 等待回复
    responses = wait_for_ai_responses(mcp_client, tabs)

    # Step 8: 保存建议
    output_dir = args.output or f"docs/features/browser-collab-{int(time.time())}"
    collect_and_save_suggestions(responses, plan_context, output_dir)

    # 关闭MCP
    mcp_client.close()

if __name__ == "__main__":
    main()
```

---

**版本**: 1.0.0
**最后更新**: 2026-01-21
**维护者**: Planning Team
