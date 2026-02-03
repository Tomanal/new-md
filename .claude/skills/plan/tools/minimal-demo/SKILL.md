---
name: minimal-demo
description: 最小化验证Demo工具 - 创建快速可行性验证的最小化demo，30分钟内验证技术方案
category: Plan Tools
tags: [demo, validation, poc, testing, planning]
parent_skill: plan
---

# Minimal Demo - 最小化验证Demo工具

## 概述

创建最小化demo验证技术方案可行性。这是Plan探索模式的**关键环节**，通过快速实现核心功能来验证技术选型，为团队和自己建立信心。

## 核心理念

**最小化原则**（Minimum Viable Demo）:
- ⏱️ **时间限制**: 30分钟内完成
- 🎯 **单一目标**: 只验证核心功能
- 💡 **快速反馈**: 立即知道方案是否可行
- 📚 **学习为主**: 不追求完美，追求理解
- 💪 **建立信心**: 给自己和团队信心继续

## 用途

- 验证技术可行性（这个库/框架能否work？）
- 测试关键功能（核心API是否好用？）
- 评估性能（响应时间是否可接受？）
- 检验集成（能否与现有系统集成？）
- 学习成本（团队能否快速上手？）

## 使用方式

```bash
# 创建前端demo
/minimal-demo --type frontend --tech react --objective "验证Zustand状态管理"

# 创建后端demo
/minimal-demo --type backend --tech fastapi --objective "验证Surprise推荐算法"

# 创建全栈demo
/minimal-demo --type fullstack --objective "验证WebSocket实时通信"

# 交互式创建
/minimal-demo
```

## 参数

| 参数 | 类型 | 必需 | 默认值 | 说明 |
|------|------|------|--------|------|
| type | string | 是 | - | demo类型: frontend/backend/fullstack |
| tech | string | 否 | 自动推断 | 技术栈 |
| objective | string | 是 | - | 验证目标（清晰描述要验证什么） |

## Demo类型与模板

### 1. 前端Demo（React示例）

**适用场景**: 验证前端库、UI组件、状态管理、API交互等

**模板**:
```jsx
// Demo.jsx
import React, { useState } from 'react';

/**
 * 最小化验证Demo
 *
 * 验证目标: [从objective参数填充]
 *
 * 预期结果:
 * - [自动生成或用户指定]
 */
function MinimalDemo() {
  const [result, setResult] = useState(null);

  const handleTest = async () => {
    try {
      // TODO: 核心验证逻辑
      const data = await testCoreFeature();
      setResult(data);
      console.log('✅ 验证成功:', data);
    } catch (error) {
      console.error('❌ 验证失败:', error);
      setResult({ error: error.message });
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <h1>最小化验证Demo</h1>
      <p><strong>验证目标</strong>: [objective]</p>

      <button
        onClick={handleTest}
        style={{
          padding: '10px 20px',
          fontSize: '16px',
          cursor: 'pointer',
          marginTop: '20px'
        }}
      >
        🧪 开始验证
      </button>

      {result && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: result.error ? '#fee' : '#efe',
          borderRadius: '5px'
        }}>
          <h3>验证结果:</h3>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

// 核心验证函数
async function testCoreFeature() {
  // [根据tech和objective生成验证代码]

  return {
    status: 'success',
    message: '功能验证通过'
  };
}

export default MinimalDemo;
```

**package.json**:
```json
{
  "name": "minimal-demo",
  "version": "0.1.0",
  "private": true,
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
    // [根据tech添加特定依赖]
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build"
  }
}
```

### 2. 后端Demo（FastAPI示例）

**适用场景**: 验证后端库、算法、API设计、数据处理等

**模板**:
```python
# demo.py
from fastapi import FastAPI
from pydantic import BaseModel
import uvicorn

app = FastAPI(title="最小化验证Demo")

class TestRequest(BaseModel):
    """测试请求"""
    data: str

class TestResponse(BaseModel):
    """测试响应"""
    status: str
    result: dict
    message: str

@app.get("/")
async def root():
    """健康检查"""
    return {
        "demo": "最小化验证",
        "objective": "[objective]",
        "status": "running"
    }

@app.post("/test", response_model=TestResponse)
async def test_core_feature(request: TestRequest):
    """
    核心功能验证

    验证目标: [objective]
    """
    try:
        # TODO: 核心验证逻辑
        result = process_and_test(request.data)

        return TestResponse(
            status="success",
            result=result,
            message="验证通过"
        )
    except Exception as e:
        return TestResponse(
            status="error",
            result={},
            message=f"验证失败: {str(e)}"
        )

def process_and_test(data: str) -> dict:
    """核心处理和验证逻辑"""
    # [根据tech和objective生成验证代码]

    return {
        "input": data,
        "output": f"Processed: {data}",
        "verification": "passed"
    }

if __name__ == "__main__":
    print("🚀 启动最小化验证Demo")
    print(f"📋 验证目标: [objective]")
    print(f"🌐 访问: http://localhost:8000")
    print(f"📖 API文档: http://localhost:8000/docs")

    uvicorn.run(app, host="0.0.0.0", port=8000)
```

**requirements.txt**:
```
fastapi==0.104.1
uvicorn[standard]==0.24.0
# [根据tech添加特定依赖]
```

### 3. 全栈Demo

**适用场景**: 验证前后端集成、实时通信、完整流程等

包含前端和后端两部分的完整demo。

## 工作流程

```python
def create_minimal_demo(demo_type, tech, objective):
    """
    创建最小化验证demo

    流程:
    1. 确定demo目录
    2. 选择模板
    3. 生成代码
    4. 生成README
    5. 生成依赖文件
    6. 显示使用说明
    """

    # 1. 确定目录
    feature_dir = get_current_feature_dir()
    demo_dir = f"{feature_dir}/test/minimal-demo"

    if os.path.exists(demo_dir):
        confirm = ask_yes_no(f"Demo目录已存在，是否覆盖？")
        if not confirm:
            return

    os.makedirs(demo_dir, exist_ok=True)

    # 2. 根据类型选择模板
    if demo_type == "frontend":
        template = load_template("frontend_demo")
    elif demo_type == "backend":
        template = load_template("backend_demo")
    elif demo_type == "fullstack":
        template = load_template("fullstack_demo")

    # 3. 生成代码（填充tech和objective）
    demo_code = generate_demo_code(template, tech, objective)

    # 写入文件
    if demo_type == "frontend":
        write_file(f"{demo_dir}/Demo.jsx", demo_code["main"])
        write_file(f"{demo_dir}/package.json", demo_code["package"])
    elif demo_type == "backend":
        write_file(f"{demo_dir}/demo.py", demo_code["main"])
        write_file(f"{demo_dir}/requirements.txt", demo_code["requirements"])

    # 4. 生成README
    readme = generate_demo_readme(demo_type, tech, objective)
    write_file(f"{demo_dir}/README.md", readme)

    # 5. 显示使用说明
    display_usage_instructions(demo_dir, demo_type)

    # 6. 询问是否立即运行
    if ask_yes_no("是否立即运行demo进行验证？"):
        run_demo(demo_dir, demo_type)

    return demo_dir
```

## README模板

每个demo都会生成详细的README.md：

```markdown
# 最小化验证Demo

## 验证目标

[从objective参数填充]

例如:
- 验证Surprise库能否处理我们的推荐场景
- 测试推荐算法的准确性
- 评估性能是否满足要求（响应时间 < 100ms）

## 技术栈

- [tech参数]
- [相关依赖...]

## 快速开始

### 1. 安装依赖

```bash
# 前端
npm install

# 后端
pip install -r requirements.txt
```

### 2. 运行demo

```bash
# 前端
npm start
# 访问 http://localhost:3000

# 后端
python demo.py
# 访问 http://localhost:8000/docs
```

### 3. 测试功能

[详细的测试步骤]

1. [步骤1描述]
2. [步骤2描述]
3. 观察结果
4. 检查控制台输出

### 4. 预期结果

✅ **成功标准**:
- [标准1]
- [标准2]
- [标准3]

## 验证清单

运行demo后，逐项确认：

- [ ] 核心功能是否work？
- [ ] API是否易用？
- [ ] 性能是否可接受？（记录实际响应时间: ___ms）
- [ ] 是否符合我们的使用场景？
- [ ] 是否容易集成到现有系统？

## 验证记录

**运行时间**: [手动填写]

**测试结果**:
- [记录实际测试结果]

**观察与发现**:
- [记录观察到的现象]
- [记录遇到的问题]
- [记录意外收获]

## 结论

**验证状态**: ✅ 通过 / ❌ 失败 / ⚠️ 需要调整

**最终评估**:
[手动填写评估结论]

**下一步行动**:
- 如果通过 → 继续Phase 4技术选型
- 如果失败 → 考虑其他方案或深入研究
- 如果需要调整 → 修改demo再次验证
```

## 输出示例

```
🔬 创建最小化验证Demo

📋 Demo配置:
  - 类型: 后端
  - 技术: FastAPI + Surprise
  - 验证目标: 验证Surprise推荐算法能否处理我们的数据

📁 创建目录: test/minimal-demo/

✅ 生成文件:
  ✅ demo.py (核心验证代码)
  ✅ requirements.txt (依赖)
  ✅ README.md (详细说明)

📖 运行说明:
  1. cd test/minimal-demo
  2. pip install -r requirements.txt
  3. python demo.py
  4. 访问 http://localhost:8000/docs

🎯 验证要点:
  - 推荐算法是否work
  - 响应时间是否 < 100ms
  - API设计是否合理
  - 是否符合我们的使用场景

💡 提示: 专注于验证核心功能，30分钟内完成
💡 不要追求完美，追求快速反馈

是否立即运行demo？(y/n):
```

## 最佳实践

### 1. 时间控制
- ⏱️ 严格控制在30分钟内
- 如果30分钟内无法完成，说明目标太大，需要简化
- 不要陷入实现细节，focus在验证目标

### 2. 目标明确
- 清晰定义"验证通过"的标准
- 只验证一个核心功能
- 不要试图验证所有功能

### 3. 代码简洁
- 不要考虑错误处理（除非验证错误处理）
- 不要考虑边界情况
- Hard code是完全可以的
- 不需要单元测试

### 4. 记录详细
- 记录验证过程
- 记录实际数据（响应时间、错误信息等）
- 记录意外发现
- 结论要明确（通过/失败/需调整）

### 5. 快速迭代
- 第一次失败很正常
- 分析失败原因
- 快速调整再试
- 不行就换方案

## 常见验证场景

### 验证库/框架功能
```python
objective = "验证Surprise库的协同过滤算法"

# demo关注点:
# - 基本API调用是否成功
# - 推荐结果是否合理
# - 性能是否可接受
```

### 验证集成可行性
```python
objective = "验证OnlyOffice能否嵌入React应用"

# demo关注点:
# - 集成代码复杂度
# - 是否有版本冲突
# - 文档编辑功能是否work
```

### 验证性能
```python
objective = "验证WebSocket能否支持100并发连接"

# demo关注点:
# - 创建100个连接是否成功
# - 消息传递延迟
# - 服务器资源占用
```

## 验证失败处理

```python
def handle_demo_failure():
    """demo验证失败后的处理"""

    print("❌ 验证未通过")

    # 分析失败原因
    failure_reason = ask_user("失败原因是什么？")

    # 记录到research.md
    record_validation_failure(failure_reason)

    # 提供选项
    options = [
        "调整demo再次验证",
        "深入研究失败原因",
        "尝试其他技术方案",
        "重新调研"
    ]

    choice = ask_user_choice("选择下一步行动", options)

    if choice == 0:
        # 修改demo
        return "refine_demo"
    elif choice == 1:
        # 深入研究
        return "deep_dive"
    elif choice == 2:
        # 换方案
        return "alternative_solution"
    else:
        # 重新调研
        return "research_again"
```

---

**用于**: Plan探索模式（最小化验证阶段 - 关键环节）
**输出**: feature/test/minimal-demo/ + 验证记录
**可被其他skills调用**: 是
**核心价值**: 给自己和团队信心，快速验证方案可行性
**版本**: 1.0
**最后更新**: 2026-01-20
