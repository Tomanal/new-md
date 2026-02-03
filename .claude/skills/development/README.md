# Development Skills Package

完整的开发工作流skill系统，支持单agent独立开发和多agent协作开发两种模式。

---

## 📦 包含的Skills

### 1. 入口Skill: `development`

开发系统的统一入口，提供两种开发模式选择。

**调用方式**:
```bash
# 单agent开发
/development

# 多agent协作开发
/development --collaborate

# 继续中断的协作任务
/development --continue --task collab-006
```

### 2. 单Agent开发: `single-agent-dev`

单个AI Terminal独立完成开发任务的完整工作流。

**特点**:
- ✅ 快速独立开发
- ✅ 适合1-3天周期
- ✅ 完整的开发-测试-提交流程

**流程**:
```
前置检查 → 任务确认 → 代码了解 → 创建分支 →
完成代码 → 测试代码 → 提交分支
```

### 3. 多Agent协作开发: `multi-agent-dev`

多个AI Terminal（Claude/Codex/Gemini/OpenCode）并行协作开发长期复杂项目。

**特点**:
- 🎯 Designer角色自动转换
- 📊 里程碑管理
- 📤 任务分发
- 🔄 开发-测试-验证循环
- 📧 邮件通知

**核心机制**:
- **通信框架**: 集成 [claude_code_bridge](https://github.com/bfly123/claude_code_bridge)
- **通信命令**: `/cask`, `/gask`, `/oask`
- **daemon架构**: 异步任务队列（caskd/gaskd/oaskd）

**流程**:
```
前置检查 → Plan完整度检查 → Designer角色转换 →
里程碑划分 → 任务分发 → 开发-测试循环 →
里程碑验证 → 完成与输出
```

### 4. 开发完成: `dev-finish`

标记开发任务完成，更新总进度文档。

**调用方式**:
```bash
# 标记当前任务完成
/dev-finish

# 指定任务
/dev-finish --task 005
```

---

## 🔧 工具包

### 1. 浏览器协作Plan: `browser-collab`

通过Google MCP控制浏览器向多个AI（Kimi/Gemini/GPT）收集Plan建议。

**特点**:
- 🌐 MCP浏览器控制
- 📤 自动消息发送
- 📊 结果对比

**调用方式**:
```bash
/browser-collab --plan docs/features/006-ai-recommendation/plan.md
```

### 2. 邮件通知: `email-notifier`

SMTP邮件发送，用于里程碑完成、任务状态等通知。

**特点**:
- 📧 SMTP支持
- 📎 附件支持
- 📄 模板系统

**配置**:
```json
{
  "smtp_host": "smtp.gmail.com",
  "smtp_port": 587,
  "smtp_user": "your-email@gmail.com",
  "smtp_password": "your-app-password"
}
```

---

## 🚀 快速开始

### 1. 安装claude_code_bridge

多agent协作开发依赖ccb进行通信。

```bash
# 克隆项目
git clone https://github.com/bfly123/claude_code_bridge.git
cd claude_code_bridge

# Linux/macOS
./install.sh install

# Windows (PowerShell)
powershell -ExecutionPolicy Bypass -File .\install.ps1 install

# 验证安装
ccb --version
cping  # 测试Codex连通性
gping  # 测试Gemini连通性
```

### 2. 配置协作终端

启动ccb以建立协作环境:

```bash
# 启动所有终端（推荐）
ccb codex gemini opencode claude

# 或只启动部分
ccb codex gemini

# 恢复之前的会话
ccb -r codex gemini
```

### 3. 配置邮件通知（可选）

```bash
# 创建配置文件
mkdir -p ~/.development
cat > ~/.development/email-config.json <<EOF
{
  "smtp_host": "smtp.gmail.com",
  "smtp_port": 587,
  "smtp_user": "your-email@gmail.com",
  "smtp_password": "your-app-password",
  "from_email": "your-email@gmail.com",
  "to_email": "recipient@example.com",
  "use_tls": true
}
EOF

# 保护配置文件
chmod 600 ~/.development/email-config.json
```

---

## 📋 使用流程

### 单Agent开发流程

```bash
# 1. 先完成plan
/plan "实现规则库管理功能"

# 2. 开始单agent开发
/development

# 3. 开发完成后标记
/dev-finish
```

### 多Agent协作开发流程

```bash
# 0. 启动ccb建立协作环境
ccb codex gemini

# 1. 先完成plan（可使用all-plan获取多AI建议）
/plan --explore "实现智能推荐系统"

# 2. 开始协作开发
/development --collaborate

# 3. Designer会自动：
#    - 划分里程碑
#    - 分配任务给协作者
#    - 监控进度
#    - 验证完成

# 4. 如果中断，可继续
/development --continue --task collab-006
```

---

## 🔄 通信机制说明

### ccb通信架构

多agent协作开发使用 **claude_code_bridge** 作为通信基础设施。

#### 核心组件

1. **通信命令**:
   - `/cask <message>` - 向Codex发送异步任务
   - `/gask <message>` - 向Gemini发送异步任务
   - `/oask <message>` - 向OpenCode发送异步任务

2. **状态查询**:
   - `cpend [N]` - 获取Codex对话历史（N轮）
   - `gpend [N]` - 获取Gemini对话历史
   - `opend [N]` - 获取OpenCode对话历史

3. **连通性测试**:
   - `cping` - 测试Codex连接
   - `gping` - 测试Gemini连接
   - `oping` - 测试OpenCode连接

#### 使用示例

**Designer分发任务**:
```bash
# Designer向Codex分发任务
Bash(cask <<'EOF'
实现规则库API层

要求:
- 创建CRUD接口
- 添加权限验证
- 编写单元测试

参考: docs/features/005-rule-library/plan.md
EOF
, run_in_background=true)
```

**协作者提交结果**:
```bash
# Codex完成后，Designer获取结果
cpend 1  # 获取最新一轮对话
```

#### daemon机制

ccb使用daemon（caskd/gaskd/oaskd）管理任务队列:

- ✅ 自动启动：首次请求时启动
- ✅ 并行队列：支持多个任务排队
- ✅ 自动停止：60秒空闲后停止
- ✅ 隔离响应：防止上下文污染

---

## 📊 产出文档结构

### 单Agent开发

```
docs/features/{id}-{name}/
├── plan.md                      # 原始plan
├── development/
│   ├── todo.md                  # 开发todo清单
│   ├── work-log.md              # 工作日志
│   ├── test-results.md          # 测试结果
│   └── completion-report.md     # 完成报告
└── (代码在feature分支中)
```

### 多Agent协作开发

```
docs/collaborative/{task-id}/
├── milestones.md                # 里程碑计划（Designer创建）
├── progress.md                  # 总进度（Designer维护）
├── reports/
│   ├── milestone-1-report.md   # 里程碑报告
│   └── final-report.md          # 最终报告
├── tasks/
│   ├── task-001.md              # 任务文档（Designer创建）
│   ├── task-001-work-log.md    # 工作日志（协作者维护）
│   └── task-001-revisions.md   # 修订记录（协作者维护）
└── communications/
    ├── messages.log             # 通信记录
    └── decisions.md             # 重要决策
```

---

## 🎯 使用建议

### 何时使用单Agent开发

- ✅ 功能相对独立
- ✅ 开发周期短（1-3天）
- ✅ 不需要并行开发多个模块
- ✅ 技术栈单一或熟悉

### 何时使用多Agent协作开发

- ✅ 大型复杂功能
- ✅ 开发周期长（>3天）
- ✅ 需要并行开发多个模块
- ✅ 涉及前后端多层架构
- ✅ 有多个AI Terminal可用

### Plan完整度要求

- **单agent**: 基本完整即可
- **协作开发**: 必须非常完整（≥80分）
  - 技术栈明确
  - 架构设计完整
  - 实施步骤具体
  - 可划分为独立里程碑

---

## 🔗 相关资源

- **claude_code_bridge**: https://github.com/bfly123/claude_code_bridge
- **claude_code_autoflow (CCA)**: https://github.com/bfly123/claude_code_autoflow
- **WezTerm** (推荐终端): https://wezfurlong.org/wezterm/

---

## 📝 版本历史

### v1.0.0 (2026-01-21)

**新增**:
- ✨ 单agent独立开发skill
- ✨ 多agent协作开发skill
- ✨ 开发完成标记skill
- ✨ 浏览器协作plan工具
- ✨ 邮件通知工具

**集成**:
- 🔗 claude_code_bridge通信机制
- 🔗 ccb daemon架构

**特性**:
- 🎯 Designer角色自动转换
- 📊 里程碑管理
- 📤 任务分发
- 🔄 开发-测试-验证循环
- 📧 里程碑完成邮件通知

---

**维护者**: Development Team
**最后更新**: 2026-01-21
**License**: MIT
