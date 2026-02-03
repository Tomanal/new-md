---
name: doc-updater
description: 文档系统更新工具 - 快速更新宪章内容和模块文档，包含完整的文档系统架构讲解
category: Documentation
tags: [documentation, update, constitution, architecture]
version: 1.0
---

# doc-updater - 文档系统更新工具

## 概述

doc-updater 是用于快速更新项目文档系统的工具，包括：
- 更新 `project.md` 宪章的特定章节
- 更新 `docx_for_ai/` 板块的README文档
- 添加和管理经验包文档
- 补充缺失的规范和规则

**与 doc-system-builder 的关系**:
- `doc-system-builder`: 初始化时**创建**完整文档系统
- `doc-updater`: 运行中**更新**文档系统的特定部分

---

## 使用时机

### 必须使用

- **宪章更新**: 需要添加/修改 project.md 的某个章节
- **规范补充**: 发现宪章缺少某项规范需要补充
- **板块文档**: 更新某个板块（frontend/backend等）的README
- **经验包**: 添加经验文档或更新导向文件

### 不使用

- 项目初始化（使用 doc-system-builder）
- 创建新功能文档（直接在 docs/features/ 创建）
- 临时笔记（直接在 docx_for_ai/drafts/ 记录）

---

## 📚 文档系统架构讲解（v3.0）

### 整体结构

```
项目根目录/
├── .claude/
│   ├── commands/
│   │   └── project.md          # 🔴 项目宪章（核心）
│   ├── skills/                  # Skills目录
│   └── templates/               # 模板文件
│
├── docs/
│   ├── PROGRESS.md              # 项目进度
│   └── features/                # 功能文档
│       └── XXX-feature-name/
│           ├── spec.md          # 功能规格
│           ├── plan.md          # 实施计划
│           └── decisions.md     # 技术决策
│
└── docx_for_ai/                 # 🔵 AI协作文档系统（v3.0）
    ├── README.md                # 总导向文件（v3.0）
    ├── experience/              # ⭐ 经验包（固定板块）
    │   └── README.md            # 经验包导向
    ├── frontend/                # 前端文档（动态板块）
    │   └── README.md
    ├── backend/                 # 后端文档（动态板块）
    │   └── README.md
    ├── database/                # 数据库文档（动态板块）
    │   └── README.md
    ├── worker/                  # 协作文档（固定板块）
    │   ├── tasks/
    │   ├── work/
    │   └── templates/
    └── drafts/                  # 草稿（固定板块）
        ├── experiments/
        └── notes/
```

### 核心文件说明

#### 1. project.md - 项目宪章（约2500行）

**位置**: `.claude/commands/project.md`

**作用**: 项目的"宪法"，所有AI必读

**结构** (12个章节):

```markdown
§1. 项目概述
    - 项目名称、类型、目标
    - 核心功能和价值

§2. 技术栈
    - 前端框架、后端框架
    - 数据库、部署工具

§3. 系统架构
    - 整体架构图
    - 模块划分

§4. 核心模块
    - 关键模块说明
    - 模块职责

§5. API规范
    - RESTful规范
    - 接口命名

§6. 数据模型
    - 核心数据表
    - 关系说明

§7. 部署架构
    - 环境配置
    - 部署流程

§8. 开发规范 ⭐
    - §8.0 文档系统使用规范 (应该有但可能缺失)
    - §8.1 Git工作流
    - §8.2 代码规范
    - §8.3 测试规范
    - §8.4 安全规范
    - §8.5 经验包更新规范 ⭐

§9. 协作规范
    - 多Agent协作
    - 任务分配

§10. ADR (架构决策记录)
    - 重大技术决策
    - 决策理由

§11. Skill库
    - 已部署的Skills
    - Skills说明

§12. 速查表
    - 常用命令
    - 快速参考
```

**更新原则**:
- ✅ 章节完整性：所有§都应该存在
- ✅ 格式一致性：遵循Markdown格式
- ✅ 内容准确性：反映项目实际情况
- ✅ 及时性：重大变更后立即更新

#### 2. docx_for_ai/ - AI协作文档系统（v3.0）

**固定板块** (所有项目必有):
- `experience/` - 经验包 ⭐
- `worker/` - 多Agent协作
- `drafts/` - 临时文件

**动态板块** (根据项目创建):
- `frontend/` - 有前端时创建
- `backend/` - 有后端时创建
- `database/` - 使用数据库时创建

**导向文件机制**:

每个板块都有README.md作为导向文件：

```
docx_for_ai/README.md           # 总导向（快速开始、板块导航）
├── experience/README.md         # 经验包导向（文档索引）
├── frontend/README.md           # 前端板块导向（待生成文档）
├── backend/README.md            # 后端板块导向（待生成文档）
└── database/README.md           # 数据库板块导向（待生成文档）
```

**导向文件作用**:
1. **快速定位**: 告诉AI去哪里找什么信息
2. **内容索引**: 列出板块内已有的文档
3. **待办提示**: 标注待生成的文档
4. **使用说明**: 说明板块的用途和维护方式

#### 3. experience/ - 经验包机制（v3.0新增）

**定位**: 项目的**知识资产库**

**文档分类**:
- `api-[描述].md` - API对接类
- `config-[描述].md` - 配置类
- `solution-[描述].md` - 方案类
- `test-[描述].md` - 测试类

**导向文件格式**:

```markdown
# 经验包导向

## 📚 经验文档索引

### API对接类

#### api-dify-integration.md
- **解决问题**: Dify平台API对接和认证
- **描述**: 详细记录了Dify API的对接流程...
- **关键词**: Dify, API, 认证
- **创建日期**: 2026-01-15
- **创建者**: Terminal-A

### 配置类

#### config-redis-cluster.md
- **解决问题**: Redis集群配置和性能优化
- **描述**: Redis Cluster模式配置，主从复制...
- **关键词**: Redis, 集群, 性能
- **创建日期**: 2026-01-18
- **创建者**: Terminal-B
```

**更新流程**:
1. 成功完成某项工作（API对接/配置/问题解决等）
2. 立即创建经验文档（使用模板）
3. 更新 `experience/README.md` 添加索引条目
4. 提交Git（记录知识资产）

---

## 🔧 更新功能

### 1. 更新 project.md 章节

**命令**: `/doc-updater update-constitution`

**交互流程**:

```
1. 选择要更新的章节
   - §1 项目概述
   - §2 技术栈
   - §8 开发规范
   - §8.0 文档系统使用规范（补充）⭐
   - §8.5 经验包更新规范
   - [其他章节...]

2. 选择更新方式
   - 完全替换（慎用！）
   - 追加内容
   - 插入子章节
   - 修改特定段落

3. 提供新内容
   - 直接输入
   - 从文件读取
   - 从模板生成

4. 预览变更

5. 确认并应用
```

**示例1: 补充§8.0文档系统使用规范**

```bash
/doc-updater update-constitution

# 选择章节：§8 开发规范
# 选择操作：插入子章节 §8.0
# 使用模板：DOC_SYSTEM_USAGE_RULES.md

# 生成内容：
## §8.0 文档系统使用规范

### 新AI接入流程
1. 必读文档顺序...
2. 查阅经验包优先...

### 导向文件使用原则
1. 优先查阅导向文件...
2. 导向文件是索引不是内容...
```

**示例2: 更新§2技术栈**

```bash
/doc-updater update-constitution

# 选择章节：§2 技术栈
# 选择操作：修改特定段落
# 定位：后端框架
# 新内容：FastAPI 0.110.0 → FastAPI 0.115.0
```

### 2. 更新板块README

**命令**: `/doc-updater update-board-readme`

**交互流程**:

```
1. 选择板块
   - experience（经验包）
   - frontend（前端）
   - backend（后端）
   - database（数据库）
   - worker（协作）

2. 选择更新内容
   - 添加文档索引
   - 更新待生成列表
   - 修改使用说明
   - 更新维护规则

3. 应用变更
```

**示例: 更新backend/README.md**

```bash
/doc-updater update-board-readme

# 选择板块：backend
# 选择操作：添加文档索引
# 新增文档：api-design.md（API设计规范）

# 自动更新：
## 📚 已生成文档

### API设计
- [API设计规范](./api-design.md) - RESTful API设计原则和实践
  创建时间：2026-01-21
```

### 3. 添加经验文档

**命令**: `/doc-updater add-experience`

**交互流程**:

```
1. 选择经验类型
   - API对接
   - 配置
   - 方案
   - 测试

2. 填写基本信息
   - 文档标题
   - 解决的问题
   - 关键词

3. 使用模板生成
   - 自动创建文档
   - 自动更新导向文件

4. 编辑补充内容
```

**示例**:

```bash
/doc-updater add-experience

# 类型：API对接
# 标题：MinIO文件上传API
# 问题：实现文件上传到MinIO存储
# 关键词：MinIO, 文件上传, S3

# 生成：
# - docx_for_ai/experience/api-minio-upload.md
# - 更新 experience/README.md 添加索引
```

### 4. 补充缺失规范

**命令**: `/doc-updater补充规范`

**功能**: 自动检测并补充宪章中缺失的规范

**检测项**:
- ✅ §8.0 文档系统使用规范是否存在
- ✅ §8.5 经验包更新规范是否存在
- ✅ 各板块README是否完整
- ✅ 经验包导向文件是否规范

**自动补充**:

```bash
/doc-updater check-missing

# 输出：
检测结果：
❌ §8.0 文档系统使用规范缺失
✅ §8.5 经验包更新规范存在
❌ backend/README.md 待生成文档列表为空
✅ experience/README.md 格式正确

是否自动补充缺失内容？[Y/n]

# 确认后自动补充
```

---

## 📋 更新规则和最佳实践

### 更新前检查

1. **备份**: 更新前先备份原文件
2. **理解**: 完全理解要更新的内容
3. **定位**: 准确定位更新位置
4. **格式**: 保持与原文档格式一致

### 更新规则

#### 对 project.md 的更新

**章节完整性规则**:
- ✅ 更新时不能删除现有章节
- ✅ 新增子章节必须符合编号规范（§8.0, §8.1...）
- ✅ 章节顺序不能打乱

**格式一致性规则**:
- ✅ 使用相同的Markdown标题级别
- ✅ 列表格式统一（- 或 1.）
- ✅ 代码块使用相同的语法高亮

**内容准确性规则**:
- ✅ 技术栈必须反映实际使用的版本
- ✅ 架构图必须与代码一致
- ✅ 规范必须可执行（不能只是空话）

#### 对 docx_for_ai/ 的更新

**导向文件规则**:
- ✅ 新增文档必须更新导向文件
- ✅ 导向文件的索引格式必须统一
- ✅ 文档路径必须使用相对路径

**板块README规则**:
- ✅ 必须包含"板块用途"章节
- ✅ 必须包含"待生成文档"章节
- ✅ 必须包含"维护规则"章节

**经验包规则**:
- ✅ 文件命名：`类型-描述.md`（如 `api-dify.md`）
- ✅ 必须包含：解决的问题、详细步骤、测试结果
- ✅ 创建后必须更新 `experience/README.md`

### 更新后验证

1. **格式检查**: 确认Markdown格式正确
2. **链接检查**: 确认所有内部链接有效
3. **内容检查**: 阅读更新内容确保准确
4. **Git提交**: 提交变更并写清楚commit message

### 常见错误避免

❌ **错误1**: 直接覆盖整个章节
```markdown
# 错误：丢失了原有的重要内容
sed -i '/^## §8/,/^## §9/d' project.md  # 危险！
```

✅ **正确**: 精确定位要修改的段落
```markdown
# 正确：只修改需要改的部分
# 使用Edit工具精确替换
```

❌ **错误2**: 创建经验文档后忘记更新导向
```markdown
# 错误：新建了文档但没人知道
touch docx_for_ai/experience/api-new.md
# 忘记更新 experience/README.md
```

✅ **正确**: 使用 doc-updater 自动处理
```markdown
# 正确：使用工具确保一致性
/doc-updater add-experience  # 自动更新导向
```

❌ **错误3**: 在错误的地方添加内容
```markdown
# 错误：把开发规范加到了§2技术栈
## §2 技术栈
...
### 代码规范  # 应该在§8！
```

✅ **正确**: 理解文档结构后正确放置
```markdown
# 正确：规范归属§8
## §8 开发规范
### §8.2 代码规范
```

---

## 🎯 使用示例

### 场景1: 补充§8.0文档系统使用规范

**背景**: 初始化后发现project.md缺少"如何使用文档系统"的规范

**操作**:

```bash
/doc-updater check-missing

# 检测到：❌ §8.0 文档系统使用规范缺失

/doc-updater update-constitution

# 选择：§8 开发规范
# 操作：插入子章节
# 章节号：§8.0
# 内容来源：使用模板 DOC_SYSTEM_USAGE_RULES

# 生成内容预览：
## §8.0 文档系统使用规范 ⭐

### 新AI接入三步骤

1. **阅读项目宪章** - `.claude/commands/project.md`
   - 完整阅读一遍（约2500行）
   - 重点关注§1（概述）、§2（技术栈）、§8（规范）

2. **查看项目进度** - `docs/PROGRESS.md`
   - 了解当前阶段
   - 查看进行中的工作

3. **查阅经验包** - `docx_for_ai/experience/`⭐
   - **必做！** 避免重复踩坑
   - 搜索相关关键词
   - 复用成功的方案

### 导向文件使用原则

#### 什么是导向文件？

导向文件是每个板块的 **README.md**，作用是**索引**而不是内容本身。

#### 如何使用导向文件？

1. **进入板块先看README**
   ```
   需要了解前端？ → 先看 frontend/README.md
   需要查API文档？ → 先看 backend/README.md
   遇到问题？ → 先看 experience/README.md
   ```

2. **导向文件告诉你**：
   - 这个板块有哪些文档
   - 这些文档分别解决什么问题
   - 哪些文档还没写（待生成列表）
   - 如何维护这个板块

3. **不要直接在导向文件找答案**：
   - 导向文件是"目录"不是"书"
   - 找到对应文档后，再去读具体内容

#### 示例

**错误做法** ❌:
```
需要了解API设计 → 打开 backend/README.md
→ README中没有详细API设计内容
→ 认为没有文档，自己瞎搞
```

**正确做法** ✅:
```
需要了解API设计 → 打开 backend/README.md
→ README显示："已生成文档：api-design.md"
→ 打开 backend/api-design.md 阅读详细内容
→ 参考文档进行开发
```

### 经验包优先原则 ⭐

**在开始任何开发工作前，必须先查阅经验包！**

#### 为什么？

- 避免重复踩坑
- 复用成功方案
- 节省开发时间

#### 何时查阅？

1. ✅ 对接新API → 搜索"api-"开头的经验
2. ✅ 配置新服务 → 搜索"config-"开头的经验
3. ✅ 遇到问题 → 搜索相关关键词
4. ✅ 实现新功能 → 搜索"solution-"开头的经验

#### 如何查阅？

```
1. 打开 docx_for_ai/experience/README.md
2. 根据索引找到相关经验文档
3. 阅读经验文档的详细步骤
4. 复用成功的配置和代码
```

#### 经验包更新

详见 §8.5 经验包更新规范

---

# 确认应用？[Y/n]
```

**结果**: §8.0成功插入到project.md，完善了文档系统使用规范

### 场景2: 添加API对接经验

**背景**: 成功对接了某个外部API，需要记录经验

**操作**:

```bash
/doc-updater add-experience

# 类型：API对接
# 标题：Feishu Webhook对接
# 问题：实现飞书机器人Webhook消息推送
# 关键词：飞书, Webhook, 通知

# 自动生成：
# 1. docx_for_ai/experience/api-feishu-webhook.md（使用模板）
# 2. 更新 experience/README.md 添加索引

# 编辑补充内容：
## 解决的问题
实现飞书机器人通过Webhook推送消息到指定群聊

## 背景
需要在任务状态变更时通知相关人员...

## 解决方案
### 核心思路
使用飞书开放平台的自定义机器人Webhook...

### 详细步骤
1. 创建自定义机器人
   - 进入飞书群聊 → 群设置 → 机器人
   - 添加自定义机器人 → 获取Webhook URL

2. 发送消息
   ```python
   import requests

   webhook_url = "https://open.feishu.cn/open-apis/bot/v2/hook/xxx"

   data = {
       "msg_type": "text",
       "content": {
           "text": "任务已完成"
       }
   }

   response = requests.post(webhook_url, json=data)
   ```

3. 验证结果
   - 检查群聊是否收到消息
   - 状态码200表示成功

## 测试结果
✅ 消息成功推送到飞书群聊
✅ 响应时间 < 500ms

## 注意事项
### 坑点
- Webhook URL必须保密，不要提交到Git
- 消息类型必须与content匹配

### 最佳实践
- 使用环境变量存储Webhook URL
- 添加重试机制处理网络错误
```

**结果**: 经验文档创建完成，experience/README.md自动更新

### 场景3: 更新backend板块README

**背景**: 新增了API设计文档，需要更新板块导向

**操作**:

```bash
/doc-updater update-board-readme

# 板块：backend
# 操作：添加文档索引
# 文档名称：api-design.md
# 文档描述：RESTful API设计规范和最佳实践

# 预览变更：
## 📚 已生成文档

### API设计
- [API设计规范](./api-design.md) - RESTful API设计原则
  - 创建时间：2026-01-21
  - 内容：命名规范、请求响应格式、错误处理

### 数据库设计
- [数据模型](./database-models.md) - 核心数据表设计
  - 创建时间：2026-01-18

# 确认应用？[Y/n]
```

**结果**: backend/README.md更新完成，新文档已索引

---

## 🔄 与其他Skill的关系

- **初始化**: doc-system-builder（创建文档系统）
- **更新**: doc-updater（本skill，更新文档）
- **查阅**: onboarding（帮助新AI快速上手）
- **规划**: plan（生成功能文档）
- **开发**: developer（日常开发，创建经验）

**工作流程**:

```
项目启动
  ↓
doc-system-builder（创建文档系统）
  ↓
开发过程中
  ├→ plan（创建功能文档）
  ├→ developer（日常开发）
  └→ doc-updater（更新宪章和经验包）⭐
       ├→ 补充规范
       ├→ 添加经验
       └→ 更新导向
  ↓
新AI接入
  └→ onboarding（查阅文档系统）
```

---

## 💡 设计理念

### 为什么需要doc-updater？

1. **文档系统会evolve**: 项目发展中需要补充规范
2. **规范需要enforced**: 确保经验包等机制被正确使用
3. **降低维护成本**: 自动化更新导向文件
4. **提高一致性**: 使用模板和规则确保格式统一

### 设计原则

1. **非破坏性**: 更新不破坏现有内容
2. **可预览**: 应用前可以预览变更
3. **可回滚**: 保留备份可以恢复
4. **自动化**: 尽量自动完成重复工作（如更新索引）

---

**版本**: v1.0.0
**最后更新**: 2026-01-21
**维护者**: Init Package Team
