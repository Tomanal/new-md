# doc-updater

**文档系统更新工具** - 快速更新宪章和模块文档

---

## 快速开始

```bash
# 检查缺失规范
/doc-updater check-missing

# 更新宪章章节
/doc-updater update-constitution

# 添加经验文档
/doc-updater add-experience

# 更新板块README
/doc-updater update-board-readme
```

---

## 核心功能

### 1. 文档系统架构讲解

完整讲解文档系统v3.0架构：
- project.md 宪章结构（12个章节）
- docx_for_ai/ 板块系统（固定vs动态）
- 经验包机制
- 导向文件系统

### 2. 宪章更新

- 补充缺失的章节（如§8.0文档系统使用规范）
- 更新现有章节
- 插入子章节
- 修改特定段落

### 3. 经验包管理

- 添加经验文档（自动使用模板）
- 自动更新导向文件
- 分类管理（API/配置/方案/测试）

### 4. 板块README维护

- 添加文档索引
- 更新待生成列表
- 修改使用说明

---

## 与doc-system-builder的区别

| 特性 | doc-system-builder | doc-updater |
|------|-------------------|-------------|
| **用途** | 初始化创建 | 运行中更新 |
| **时机** | 项目启动时 | 开发过程中 |
| **操作** | 创建完整文档系统 | 更新特定部分 |
| **范围** | 全量生成 | 增量修改 |

---

## 文档系统架构速览

```
.claude/commands/project.md        # 项目宪章（§1-§12）
  └── §8.0 文档系统使用规范 ⭐    # 如何使用文档系统
  └── §8.5 经验包更新规范 ⭐      # 何时创建经验

docx_for_ai/                        # AI协作文档
  ├── README.md                     # 总导向（快速开始）
  ├── experience/⭐                 # 经验包（固定板块）
  │   └── README.md                 # 经验索引
  ├── frontend/                     # 动态板块
  ├── backend/                      # 动态板块
  ├── database/                     # 动态板块
  ├── worker/                       # 固定板块
  └── drafts/                       # 固定板块
```

---

## 更新规则

### project.md更新

- ✅ 不能删除现有章节
- ✅ 子章节编号符合规范
- ✅ 格式与原文档一致
- ✅ 更新前先备份

### 经验包更新

- ✅ 文件命名：`类型-描述.md`
- ✅ 创建后更新导向文件
- ✅ 使用标准模板
- ✅ 必须包含测试结果

### 导向文件更新

- ✅ 新增文档必须更新索引
- ✅ 索引格式统一
- ✅ 路径使用相对路径

---

## 典型使用场景

### 场景1: 项目初始化后发现宪章缺少§8.0

```bash
/doc-updater check-missing
# 检测到：❌ §8.0 文档系统使用规范缺失

/doc-updater update-constitution
# 自动补充§8.0，包含：
# - 新AI接入三步骤
# - 导向文件使用原则
# - 经验包优先原则
```

### 场景2: 成功对接API后记录经验

```bash
/doc-updater add-experience
# 类型：API对接
# 自动创建 api-xxx.md
# 自动更新 experience/README.md
```

### 场景3: 新增板块文档需要更新导向

```bash
/doc-updater update-board-readme
# 板块：backend
# 自动添加文档索引
# 保持格式一致
```

---

## 参考资料

- 完整说明：`SKILL.md`
- 文档系统v3.0总结：`E:\skills\skills_packages\init\INIT_PACKAGE_V3_SUMMARY.md`
- project.md模板：`E:\skills\skills_packages\init\templates\`

---

**版本**: v1.0.0
**维护**: Init Package Team
