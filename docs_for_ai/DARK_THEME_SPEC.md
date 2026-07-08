# NewMD 深色主题设计规范 v1.0(唯一权威版本)

> 状态:**定稿**。本规范综合 3 份候选方案 + 3 份对抗评审,并逐条对照 `/opt/newmd/source` 真实源码与 `/opt/newmd/screenshots` 真实截图核验后写成,是「深色主题全量改造」任务的唯一依据。凡本规范与候选方案 JSON 原文冲突之处,以本规范为准。

---

## 0. 决策摘要

**选定基座:方案一「NewMD · Slate Depth」(slate 中性色阶 + 三级背景差 + 发丝描边)。**

理由(按权重排序):

1. **代码已经替你决定了**——`src/renderer/src/styles/index.css` 里 `html.dark` 作用域下的 CSS 变量早已把 `--app-bg` 定为 `#0f172a`(即 `slate-900`)、`--app-fg` 定为 `#e2e8f0`(`slate-200`)、`--scrollbar-thumb` 定为 `#334155`(`slate-700`)。这不是三份候选方案里任何一份的功劳,是这次评审都没读到的、**已经上线的**深色地基。选 zinc 或 stone 作为深色专属中性色系,等于让新写的 Tailwind `dark:` 类和已经生效的 CSS 变量各说各话、两套"灰"互相打架。选 slate 是唯一能和现状零冲突延伸的选项。
2. 两份评审(WCAG 复核、品牌一致性与可落地性复核)独立地把 Slate Depth 判为第一名,核心原因一致:它是三份里对真实源码取证最扎实、最少臆造产品行为的一份(参见 §2 现状勘误)。
3. 第三份评审(美学与工艺)判 Elevated Glass 第一,理由是 Slate Depth "克制到冷淡、丢了 NewMD 原本柔软亲和的气质"。这条批评本身成立,但不构成换基座的理由——把它变成**嫁接项**(见下)比换一套和现状 CSS 变量脱钩的中性色系代价更低、风险更小。

**从其它方案/评审吸收的 graft(已写入正文,不是选项,是规范的一部分):**

| 来源 | 吸收内容 | 落地位置 |
|---|---|---|
| Elevated Glass | 卡片**保留**非零阴影(`shadow-lg shadow-black/30`),不做成 GitHub 式纯描边分层,挽回"柔软浮起"的产品性格 | §4 cardBg / §12 |
| Elevated Glass | `ring-1 ring-white/5` 内侧高光,给弹层一点材质反光,弥补纯色分层在深色下"扁" | §4 elevatedBg |
| Elevated Glass | hover(瞬态叠加)→ active(按下)→ selected(常驻)三态词汇表,比"选中/未选中"二态更精细 | §4 hoverSurface、§7 |
| Elevated Glass | 强调色 500 档只许用于填充/边框,正文级文字一律用 400 档 | §4 accentAmber 等、§11 |
| Warm Ink | "琥珀稀缺原则"——品牌发光只留给 2–4 个真正的签名时刻,其余交互反馈回归中性色阶,不是每个 hover 都要发光 | §3 纪律 6、§9 |
| Warm Ink | 结构性元素(引用块、分隔线)刻意保持中性、不占用强调色额度 | §6 编辑器 |
| Warm Ink / 方案一 | 侧边栏 `bg-white/70 backdrop-blur` 磨砂质感必须原样延续到深色,不能拍平成不透明纯色 | §4 sidebarBg |
| 方案一(唯一） | "先读真实源码再定规范"的方法论;三份方案共有的 amber/blue 实心填充配深色文字规则,整理为机械化强制检查项 | §3 纪律 5、§11 |

**本规范独立于三份方案之外新增的修正(来自本次亲自复核 `/opt/newmd/source`,三份候选与三份评审均未发现或未讲透):**

- **milkdown.css 是死代码**——全仓库没有任何 `.tsx` 文件 import 它,真正生效的是 `milkdown-minimal.css`(+ 第三方 `@milkdown/crepe/theme/nord.css`)。三份候选方案的 Milkdown 专章分析的**全部是死文件**,行内代码颜色、引用块颜色、链接颜色全部对不上真实渲染结果。本规范第 §6 章直接对真实文件重写。
- **真实行内代码颜色是 `#e11d48`(rose-600),真实链接/引用块/代码块聚焦色是 `#6366f1`(indigo-500)**,不是任何候选方案猜的 pink 或纯 blue。
- **indigo 是第 6 个真实存在的系统强调色**,用于「Agent 同步」按钮/标签(TasksWidget.tsx)、天气组件(WeatherWidget.tsx)、以及编辑器链接/引用块/代码块交互态——三份候选方案全部漏掉,本规范补齐。
- **不存在"五类组件各自固定一个强调色"的左侧色条系统**——这是三份候选方案里两份(Warm Ink、Elevated Glass)共同臆造、且互相矛盾的产品行为。真实机制是:事件倒数 = 用户逐条目从 6 色里选;任务视图 = 按状态(待办/进行中/阻塞/完成)固定 4 色;待办事项 = 按分组从 6 色(含 pink、cyan,运行时内联 hex,非 Tailwind 类)轮转;日历、RSS **目前没有**左侧色条。本规范按真实机制逐组件给出深色映射,不引入新的产品行为。
- **全仓库 `dark:` 覆盖率极低**——只有 3 个文件有任何 `dark:` 类(`CountdownWidget.tsx` 52 处、`SettingsModal.tsx` 40 处、`Sidebar.tsx` 仅 4 处且只在页脚),其余包括 `AppLayout.tsx`(顶部标题栏,四张截图都可见)、`Dashboard.tsx`(工作台本体)、`BoardView.tsx`、`TasksWidget.tsx`、`CalendarWidgetNew.tsx`、`RssFeedWidget.tsx`、`TodosWidget.tsx`、`Editor.tsx`、`MilkdownEditor.tsx`、`Toast.tsx`、`RenameModal.tsx`、`BoardPresetPicker.tsx` 等**全部是 0 处**。完整清单见 §13。
- **对比度数字全部用 WCAG 相对亮度公式对本项目实际安装的 `tailwindcss@3.4.19` 色值重新编程计算**(见 §12),不采信候选方案自报的数字,交叉验证后多数吻合、少数(如 violet-500/indigo-500 用作实心文字配色的边界值)予以订正。
- `package.json` 里 `@tailwindcss/vite: ^4.0.0` 是**未被使用的死依赖**——`vite.config.ts` 只挂了 `@vitejs/plugin-react`,实际生效的是 `tailwindcss@3.4.19` + PostCSS + `tailwind.config.js` 里的 `darkMode: 'class'`。已确认 `slate-950`(`#020617`)等色阶在该版本原生可用,本规范所有类名零臆造风险。

---

## 1. 现状勘误(写在最前面,因为它决定了后面所有 token 该怎么用)

在读规范正文之前,实施团队必须知道以下几件事,否则会踩三份候选方案已经踩过的坑:

1. **`html.dark` 是唯一开关**,由 `src/renderer/src/utils/theme.ts` 的 `applyThemeClass()` 维护(`document.documentElement.classList.toggle('dark', isDark)`),`tailwind.config.js` 已配置 `darkMode: 'class'`。任何新样式只需要 `dark:` 前缀或 `html.dark` 后代选择器,**不需要、也不允许**引入 `prefers-color-scheme` 媒体查询或第二套开关。
2. `index.css` 里 `html.dark` 已经定义了 `--app-bg/--app-fg/--scrollbar-thumb/--scrollbar-thumb-hover` 四个 CSS 变量,驱动 `<body>` 背景色和全局 `::-webkit-scrollbar`。**这套机制保留、不要删**,它是应用冷启动时防止"先白屏一下再变深色"的关键(在 React 挂载前就能生效)。但 `AppLayout.tsx` 的根 `<div>` 用 `bg-[#fafafa]` 硬编码覆盖在 `<body>` 之上,并且零 `dark:` 类,导致这套变量对主内容区实际上**形同虚设**(用户看到的一直是 AppLayout 自己的背景色,不是 body 的)。本规范 §13 给出 AppLayout 的显式 `dark:` 类,让两层背景色数值保持一致而不是相互覆盖。
3. **Milkdown 编辑器的深色改造入口是 `src/renderer/src/styles/milkdown-minimal.css`**,不是体量更大、看起来更完整的 `milkdown.css`(后者是死代码,删不删无所谓,但绝不能在它身上做任何深色改造,改了也不会生效)。Crepe/ProseMirror 渲染出的 DOM 不受 React className 控制,**必须**在这个文件里以 `html.dark <原选择器>` 的形式追加原生 CSS 规则、写字面 hex/rgba 值,不能写 `dark:bg-rose-500/10` 这类 Tailwind 语法(那对这份文件里的选择器不起作用)。
4. **"组件卡左侧彩色强调边框"不是一个统一系统**,而是三种不同的真实机制(详见 §7),深色改造要分别处理,不要发明"每类组件一个身份色"的新产品行为。
5. 代码库里存在两个历史遗留、**已确认零引用、可忽略**的死文件:`components/Layout.tsx`、`components/TodoWidget.tsx`(单数,注意与实际使用的 `widgets/TodosWidget.tsx` 复数区分)、`components/CalendarWidget.tsx`(旧版,注意与实际使用的 `widgets/CalendarWidgetNew.tsx` 区分)。不要在这三个文件上花时间。
6. 代码库里 **`rose`/`red` 与 `emerald`/`green` 两套语义相近的色族同时存在**(`Toast.tsx`、`SaveStatusIndicator.tsx`、`RenameModal.tsx` 用 `red`/`green`;其余绝大多数组件用 `rose`/`emerald`)。这是浅色模式下已经存在的历史不一致,**不在本次深色规范的修复范围内**(改色族是浅色改动),本规范对 `red`/`green` 单独给出深色映射(与 `rose`/`emerald` 的映射结构一致,数值不同),但建议产品侧后续单开一个浅色清理任务统一色族。

---

## 2. 实施纪律(5 条,机械执行,不需要设计判断)

1. **统一开关**:一律用 `html.dark` 祖先选择器生效(Tailwind `dark:` 前缀或 CSS 里手写 `html.dark .foo`)。禁止 `@media (prefers-color-scheme: dark)`,禁止组件内自行判断 `isDark` 后拼字符串类名(唯一允许的例外见 §7.3 TodosWidget 分组色,那是运行时内联 hex,无法用 className 覆盖)。
2. **禁止臆造 Tailwind 类**。本规范用到的所有类名均已核实为 `tailwindcss@3.4.19` 原生支持(含 `slate-950`、`shadow-{color}/{opacity}`、`ring-{color}/{opacity}` 等 v3.4 语法)。不要发明形如 `dark:glow-amber` 之类不存在的工具类,也不要在同一元素上叠加多个 `shadow-*`/`dark:shadow-[...]`——Tailwind 的阴影类共用同一个 `--tw-shadow` CSS 变量,后写的类会整体覆盖前一个而不是像 `border`/`background` 那样自然叠加,一个元素上只能有一个生效的 `shadow-*` 声明(可以是 `dark:shadow-xl` 覆盖 `shadow-sm`,但不能指望 `shadow-lg dark:shadow-[0_0_16px_...]` 两者都算数)。
3. **amber 文字在深色下用 `text-amber-400`**(对卡片 `slate-900` 背景 ≈10.7:1,对画布 `slate-950` ≈12.4:1,对弹层 `slate-800` ≈8.8:1,全部 AAA)。`text-amber-500` 仅用于实心填充或边框场景,**不用于正文级文字**——它在深色卡片背景上依然过关(≈8.3:1),但比 400 档发闷、不够"发亮",且为了和 blue/rose/emerald/violet/indigo 的"文字一律 400 档"规则保持机械一致、零例外,统一用 400。
4. **实心填充配文字色只有一条规则,零例外**:任何 `bg-{accent}-500` 实心色块(按钮、徽标、今天高亮)在深色下配文字/图标,一律用 `dark:text-slate-950`,不用 `dark:text-white`。这条规则对 amber(9.39:1)、blue(5.48:1)、rose(5.49:1)、emerald(7.95:1)、violet(4.76:1)、indigo(4.52:1)六色全部验证 ≥4.5:1(见 §12),可以无脑套用,不需要逐色判断"这个颜色够不够亮"。**这是全应用范围内最高优先级的机械修正**,现状里至少有 8 处真实存在的 `bg-amber-500 text-white` / `bg-blue-500 text-white` 组合(清单见 §11),逐一替换即可。
5. **发丝描边允许低对比度,是设计意图不是缺陷,但仅限装饰性场景**:卡片轮廓、列表分隔线这类"形状本来就靠背景阶梯认出来"的线,用 `dark:border-slate-800`(对卡片背景仅 ≈1.2:1),这是刻意的、GitHub/Linear/Vercel 共享的惯例。但功能性边界(输入框、下拉、Modal 静止态边框)默认用 `dark:border-slate-700`(≈1.7:1,同样不达 WCAG 1.4.11 的 3:1,是对现状 `CountdownWidget`/`SettingsModal` 已上线代码的忠实延续,详见 §12 的诚实自检);**唯一不允许打折扣的是键盘 focus 态**,必须用不透明的 `dark:focus:border-amber-500`(≈8.3–9.4:1)配合 `dark:focus:ring-2 dark:focus:ring-amber-500/25`,不能用 `border-amber-500/60` 这种半透明写法(半透明叠加在深色输入框底色上实测只剩 ≈3.7–3.9:1,接近临界值,一旦背景再深一点或透明度再低一点就会跌破)。需要更严格达标(≥3:1)的团队可把 `borderStrong` 整体升级为 `dark:border-slate-500`(≈3.1–3.8:1),作为有文档记录的可选升级路径,而非默认值。
6. **琥珀稀缺原则**:amber 的"发光/强调"用法全局最多只保留 4 个签名时刻——① 主 CTA 实心按钮、② 日历/看板"今天"高亮、③ 输入框 focus 环、④ 拖拽中的卡片提示环。除此之外的 hover/active/选中反馈一律用中性 `slate` 透明度变化(见 §4 hoverSurface),不要在每个 hover 上都叠一层琥珀色——这是从 Warm Ink 与美学评审共同意见里吸收的纪律,现状 `CountdownWidget.tsx` 已经有多处 `dark:hover:bg-amber-500/10`(置顶按钮)之类的局部发光,予以保留(它们属于"卡片内已建立的局部强调",不算滥用),但**不要把这个模式扩散到侧边栏导航项、下拉菜单项等通用列表 hover 上**,那些一律用中性色。

---

## 3. 【总表】语义角色 → 精确 Tailwind `dark:` 类

> 背景三级阶梯:`appBg(950)` → `sidebarBg/cardBg(900)` → `elevatedBg/insetBg(800)`。这是有意的三级而非四级模型——现状 `CountdownWidget.tsx` 的输入框、子面板已经统一用 `dark:bg-slate-800` 表达"卡片内嵌套一层",没有像 GitHub 那样把输入框做成比卡片更暗的"凹陷"色,继续复用这个已验证的约定,比另起一套更精细的四级模型更重要。

| 语义角色 | 最终 Tailwind `dark:` 类 | 说明 / 对应真实文件 |
|---|---|---|
| **app 背景(画布)** | `dark:bg-slate-950` | 工作台/看板页面根容器、`react-grid-layout` 网格空隙、Milkdown 编辑器书写区背景。全局最深一级。 |
| **侧边栏背景** | `dark:bg-slate-900/70 dark:backdrop-blur dark:border-slate-800` | `Sidebar.tsx` 根 `<aside>`。**必须**保留 `backdrop-blur`,不能拍平成不透明纯色——这是现状 `bg-white/70 backdrop-blur` 磨砂质感在深色下的直接延续,三份候选方案里只有一份做对,已被两份评审列为必须并入的修正项。 |
| **卡片背景**(标准) | `dark:bg-slate-900 dark:border dark:border-slate-800 dark:shadow-lg dark:shadow-black/30` | `WidgetCard.tsx`、`RssFeedWidget.tsx` 自带卡片壳、`Dashboard.tsx` 两张工作台卡片。**保留阴影**(不用 `shadow-none`),这是对 Elevated Glass 的吸收,挽回"柔软浮起"的产品气质;`hover` 态描边升级为 `dark:hover:border-slate-700`,不追加 `hover:shadow`(阴影已经是常驻状态,不需要 hover 才出现)。 |
| **elevated 背景**(浮层:下拉/右键菜单/Tooltip/Modal 主体) | `dark:bg-slate-800 dark:border dark:border-slate-700 dark:shadow-xl dark:shadow-black/40 dark:ring-1 dark:ring-white/5` | `SettingsModal.tsx` 对话框主体(现状已是 `dark:bg-slate-800`,验证正确,直接延用)、`BoardView.tsx` 添加组件下拉、`RenameModal.tsx`、`BoardPresetPicker.tsx`。`ring-white/5` 是对 Elevated Glass 的吸收,给纯色分层补一点材质高光。 |
| **inset 背景**(卡片内再嵌套一层:输入框、子面板) | `dark:bg-slate-800 dark:border dark:border-slate-700` | `CountdownWidget.tsx` 输入框、"从日历导入"子面板(现状已验证正确,直接延用);数值上与 elevated 相同,语义不同(一个浮在卡片之上,一个嵌在卡片内部,inset 不需要阴影/高光环)。 |
| **一级标题 / 最强调文字** | `dark:text-slate-100` | 页面 `<h1>`、卡片标题、编辑器 h1–h3、`strong`。对卡片 ≈16.3:1、对画布 ≈18.4:1,AAA。 |
| **正文 / 常规交互文字** | `dark:text-slate-300` | 段落、列表项、卡片正文、编辑器正文、输入框以外的说明性文字。对卡片 ≈12.0:1、对画布 ≈13.6:1,AAA。 |
| **输入框内容文字**(例外,固定用最亮档) | `dark:text-slate-100` | 用户正在编辑的文字应始终保持最高可读性,不随其所在容器的语义降级(现状 `CountdownWidget`/`SettingsModal` 输入框已如此处理)。 |
| **次要 / 弱化文字** | `dark:text-slate-400` | 时间戳、字节数、卡片副标题、图标默认色。对卡片 ≈7.0:1、对画布 ≈7.9:1,AAA。**注意**:很多现状代码里 `text-slate-400` 在深色下直接写 `dark:text-slate-400`(数值不变)也是对的——slate-400 在近黑背景上同样有 ≈7:1,不需要每次都换一档,不要过度设计。 |
| **占位符 / 禁用态** | `dark:placeholder:text-slate-500` | 仅限 placeholder 与 disabled 态,≈3.75:1,不达 4.5:1,不能用于任何需要阅读的正文。 |
| **最弱装饰性图标 / 空状态说明** | `dark:text-slate-600` | 空状态大图标、拖拽手柄默认色、"·"分隔符。≈2.4:1,纯装饰、不承载信息时才可用。 |
| **默认发丝描边**(卡片轮廓、分隔线、`divide`) | `dark:border-slate-800` / `dark:divide-slate-800` | 装饰性,≈1.2:1,设计意图见纪律 5。 |
| **功能性边框**(输入框/下拉/Modal 静止态) | `dark:border-slate-700`(严格合规可升级 `dark:border-slate-500`) | ≈1.7:1(升级档 ≈3.1–3.8:1),见纪律 5、§12 诚实自检。 |
| **focus 边框 + 环**(唯一不打折扣的场景) | `dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25` | 必须不透明,≈8.3–9.4:1。 |
| **悬浮面**(列表行/侧栏项/ghost 按钮,宿主为 900/950 面) | `dark:hover:bg-slate-800/60` | 瞬态、松手即消失。 |
| **悬浮面**(宿主已是 elevated 800 面,如下拉菜单项) | `dark:hover:bg-slate-700/50` | 现状 `SettingsModal.tsx` 左侧导航已用此值,直接延用。 |
| **按下 / 激活瞬间态** | `dark:active:bg-slate-800`(宿主 900/950)或 `dark:active:bg-slate-700`(宿主 800) | 比 hover 更深一步,松开恢复。 |
| **常驻选中态**(侧栏当前看板/笔记、Tab 激活) | 品牌分区色见下,或中性 `dark:bg-slate-800` | 不透明、持续存在,区别于瞬态 hover。 |
| **输入框 / 文本域 / 日期选择器** | `dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25` | 与现状 `CountdownWidget`/`SettingsModal` 共享 `inputClass` 一致,新增 focus ring(现状没有,属增强)。 |
| **amber 文字 / 图标 / 链接** | `dark:text-amber-400` | 见纪律 3。 |
| **amber 实心填充** | `dark:bg-amber-500 dark:text-slate-950`(如需 hover 用 `dark:hover:bg-amber-400`) | 见纪律 4,禁止 `dark:text-white`。 |
| **amber 柔和徽标** | `dark:bg-amber-500/20 dark:text-amber-300` | 现状 `CountdownWidget` 徽标公式,实测 ≈7.1–8.7:1。 |
| **blue 文字 / 图标 / 链接** | `dark:text-blue-400` | ≈5.8–7.0:1。 |
| **blue 实心填充** | `dark:bg-blue-500 dark:text-slate-950` | ≈5.5:1,见纪律 4。 |
| **blue 柔和徽标** | `dark:bg-blue-500/20 dark:text-blue-300` | ≈6.2–7.6:1。 |
| **rose 文字 / 图标**(危险 / 删除) | `dark:text-rose-400` | ≈5.4–6.6:1。 |
| **rose 实心填充** | `dark:bg-rose-500 dark:text-slate-950` | ≈5.5:1。 |
| **rose 柔和徽标 / hover** | `dark:bg-rose-500/10`(hover 面,现状已验证)或 `dark:bg-rose-500/20 dark:text-rose-300`(徽标,≈6.4–7.7:1) | |
| **emerald 文字 / 图标**(成功 / 文档库) | `dark:text-emerald-400` | ≈7.6–9.3:1。 |
| **emerald 实心填充** | `dark:bg-emerald-500 dark:text-slate-950` | ≈8.0:1。 |
| **emerald 柔和徽标** | `dark:bg-emerald-500/20 dark:text-emerald-300` | ≈6.8–8.5:1。 |
| **violet 文字 / 图标**(倒数第五色 / Agent 图标) | `dark:text-violet-400` | ≈5.4–6.6:1。 |
| **violet 实心填充** | `dark:bg-violet-500 dark:text-slate-950` | ≈4.76:1,**六色中margin 最薄的一档**,实施后建议肉眼复查一次。 |
| **violet 柔和徽标** | `dark:bg-violet-500/20 dark:text-violet-300` | ≈6.4–7.7:1。 |
| **indigo 文字 / 图标**(新增第 6 强调色:Agent/同步/系统级交互) | `dark:text-indigo-400` | ≈4.9–6.0:1,见 §2 新发现。 |
| **indigo 实心填充** | `dark:bg-indigo-500 dark:text-slate-950` | ≈4.52:1,同样偏薄,建议肉眼复查。 |
| **indigo 柔和徽标 / hover** | `dark:bg-indigo-500/10`(hover,如 Agent 标签背景)或 `dark:bg-indigo-500/20 dark:text-indigo-300`(徽标,≈5.9–7.2:1) | |
| **Modal 遮罩** | `dark:bg-black/60 dark:backdrop-blur-sm` | 深色画布本身已很暗,60% 黑 + 轻微模糊才能产生等效压暗感;弹层(下拉/Tooltip)不加遮罩。 |
| **卡片阴影** | `dark:shadow-lg dark:shadow-black/30` | 见 cardBg,保留而非去除。 |
| **浮层阴影** | `dark:shadow-xl dark:shadow-black/40 dark:ring-1 dark:ring-white/5` | 见 elevatedBg。 |
| **拖拽中卡片**(签名时刻之一) | `dark:shadow-xl dark:shadow-black/40 dark:ring-2 dark:ring-amber-500/40` | 松手后回落到常规 cardBg 阴影。 |

---

## 4. 【速查表】常见浅色类 → 深色类

| 浅色类 | 深色类 | 备注 |
|---|---|---|
| `bg-white`(卡片/表面) | `dark:bg-slate-900` | 标准卡片 |
| `bg-white`(Modal/下拉/Tooltip) | `dark:bg-slate-800` | elevated 层级,不是 900 |
| `bg-white`(输入框) | `dark:bg-slate-800` | inset 层级 |
| `bg-white/70`(侧边栏,已带 backdrop-blur) | `dark:bg-slate-900/70` | 保留 backdrop-blur 不变 |
| `bg-white/80`、`bg-white/90`(半透明卡片/标题栏) | `dark:bg-slate-900/80`、`dark:bg-slate-900/90` | 同比例延续透明度 |
| `bg-slate-50`(App 画布,`#fafafa` 近似值) | `dark:bg-slate-950` | |
| `bg-slate-50`(凹陷小面板,如 StatTile) | `dark:bg-slate-900/40` | 现状 `SettingsModal.tsx` 已验证 |
| `bg-slate-100`(分段控件轨道/凹槽) | `dark:bg-slate-900/50` | 现状外观分段控件已验证 |
| `bg-slate-100`(中性徽标/胶囊/inactive tab) | `dark:bg-slate-700/50` 或 `dark:bg-slate-800` | 二选一均可,前者更贴近现状 `hover:bg-slate-700/50` 数值 |
| `text-slate-900` / `text-slate-800` | `dark:text-slate-100` | 标题类,两档在深色下合并为一档 |
| `text-slate-700`(正文/描述) | `dark:text-slate-300` | 默认 |
| `text-slate-700`(**输入框里用户打的字**) | `dark:text-slate-100` | 例外,见总表 |
| `text-slate-600` | `dark:text-slate-300` | 与 700 同档 |
| `text-slate-500` | `dark:text-slate-400` | 时间戳/计数等次要文字 |
| `text-slate-400`(可见的次要内容:副标题/元信息) | `dark:text-slate-400` | **数值不变**,slate-400 在深色背景上同样 ≈7:1,不要过度设计 |
| `placeholder:text-slate-400` | `dark:placeholder:text-slate-500` | 仅占位符 |
| `text-slate-300`(纯装饰图标) | `dark:text-slate-600` | |
| `border-slate-200`、`border-slate-200/60`、`border-slate-200/80` | `dark:border-slate-800` | 装饰性发丝边 |
| `border-slate-300` | `dark:border-slate-700`(严格合规 `dark:border-slate-500`) | 功能性边框 |
| `divide-slate-200` | `dark:divide-slate-800` | |
| `hover:bg-slate-50` | `dark:hover:bg-slate-800/60` | 宿主 900/950 面 |
| `hover:bg-slate-100` | `dark:hover:bg-slate-700/50` | 宿主 800 面(下拉菜单项等) |
| `hover:bg-slate-200` | `dark:hover:bg-slate-600/60` | 更强悬浮反馈(如 TodosWidget 标签) |
| `active:bg-slate-100`、`active:scale-95` | `dark:active:bg-slate-800`,`active:scale-95` 保留不变 | 缩放类效果与主题无关 |
| `ring-slate-400 ring-offset-white`(颜色选择器选中环) | `dark:ring-slate-500 dark:ring-offset-slate-800` | 现状 `CountdownWidget` 已验证 |
| `focus:border-amber-400`(现状,无 dark 变体) | `dark:focus:border-amber-500 dark:focus:ring-2 dark:focus:ring-amber-500/25` | 新增 ring 是增强项 |
| `focus:border-blue-500 focus:ring-blue-500/20`(RenameModal 等中性表单) | `dark:focus:border-blue-400 dark:focus:ring-2 dark:focus:ring-blue-400/20` | 蓝色系表单聚焦的深色等价 |
| `shadow-sm`、`shadow`(卡片) | `dark:shadow-lg dark:shadow-black/30` | 见总表,不是 `shadow-none` |
| `shadow-lg`、`shadow-xl`(弹层) | `dark:shadow-xl dark:shadow-black/40 dark:ring-1 dark:ring-white/5` | |
| `shadow-2xl`(大型 Modal) | `dark:shadow-2xl dark:shadow-black/50` | |
| `bg-black/20`、`bg-black/30`、`bg-black/40`(遮罩) | `dark:bg-black/60 dark:backdrop-blur-sm` | |
| `bg-amber-50`、`bg-amber-100`(柔和底色) | `dark:bg-amber-500/20`(配 `dark:text-amber-300`) | |
| `bg-blue-50`、`bg-blue-100` | `dark:bg-blue-500/20`(配 `dark:text-blue-300`) | |
| `bg-rose-50` | `dark:bg-rose-500/10`(hover 用)或 `/20`(徽标用) | |
| `bg-emerald-50` | `dark:bg-emerald-500/20`(配 `dark:text-emerald-300`) | |
| `bg-violet-50` | `dark:bg-violet-500/20`(配 `dark:text-violet-300`) | |
| `bg-indigo-50` | `dark:bg-indigo-500/10`(hover/标签用) | |
| `text-red-*` / `bg-red-*`(Toast、SaveStatusIndicator、RenameModal 的错误态,历史遗留色族) | `dark:text-red-400` / `dark:bg-red-500/10` | 结构同 rose,数值独立,不强行改色族 |
| `text-green-*` / `bg-green-*`(Toast、SaveStatusIndicator 的成功态) | `dark:text-green-400` / `dark:bg-green-500/10` | 结构同 emerald,数值独立 |
| `bg-gradient-to-br from-slate-50 to-slate-100/50`(Dashboard 背景) | `dark:from-slate-950 dark:to-slate-900/50` | |
| `bg-gradient-to-r from-white to-slate-50/30`(Editor 头部) | `dark:from-slate-900 dark:to-slate-800/40` | |
| `bg-gradient-to-r from-slate-50/50 to-white`(Editor 尾部) | `dark:from-slate-800/40 dark:to-slate-900` | 方向与头部对称 |
| `bg-[#fafafa]`(AppLayout 根容器,任意值硬编码) | `dark:bg-slate-950` | |

---

## 5. 专章:Milkdown 编辑器深色化

**先纠正一个所有候选方案共有的错误:三份候选方案的 Milkdown 分析全部针对 `src/renderer/src/styles/milkdown.css`,但这个文件在整个仓库里没有任何 `.tsx` import 它——是死代码。真正生效的文件是 `src/renderer/src/styles/milkdown-minimal.css`(被 `MilkdownEditor.tsx`、`Editor.tsx`、`StandaloneEditor.tsx` 三处 import),外加 Crepe 自带的 `@milkdown/crepe/theme/nord.css`(在 `milkdown-minimal.css` 之前加载,后者靠更长的选择器把大部分属性覆盖掉)。**

Crepe/ProseMirror 渲染出的富文本 DOM 不受 React `className` 控制,唯一落地方式是在 `milkdown-minimal.css` 里以 `html.dark <原选择器>` 追加原生 CSS 规则并写字面颜色值。以下是**真实选择器 + 真实浅色值 + 建议深色值**的完整对照(浅色值均逐行核对自当前 `milkdown-minimal.css` 源码,不是猜测):

| 元素 / 选择器 | 现状浅色值 | 建议深色值(写入 `html.dark .milkdown-container ...`) | 说明 |
|---|---|---|---|
| `.milkdown-container`、`.milkdown-container .milkdown` | `background: #ffffff` | `background: #020617`(slate-950) | 与 appBg 同级,最"安静"的书写面 |
| `.ProseMirror` 正文 | `color: #1a1a1a` | `color: #cbd5e1`(slate-300) | 不用纯白,长文阅读更舒适 |
| `.ProseMirror h1` | `color: #111827; border-bottom: 2px solid #e5e7eb` | `color: #f1f5f9`(slate-100); `border-bottom: 2px solid #1e293b`(slate-800) | |
| `.ProseMirror h2` | `color: #1f2937` | `color: #f1f5f9` | 深色下不再三档递减,统一走字号/字重区分层级 |
| `.ProseMirror h3` | `color: #374151` | `color: #f1f5f9` | |
| `.ProseMirror h4/h5/h6` | `color: #4b5563` | `color: #e2e8f0`(slate-200,比 h1-3 略降一档,保留一点层级) | |
| `.ProseMirror strong` | 继承(实际渲染 `#111827`) | `color: #f1f5f9` | |
| `.ProseMirror del`、`s` | `color: #6b7280` | `color: #94a3b8`(slate-400) | |
| `.ProseMirror code`(行内代码) | `background: #f3f4f6; border: 1px solid #e5e7eb; color: #e11d48`(**真实值是 rose-600,不是任何候选方案猜的 pink**) | `background: rgba(244,63,94,0.12); border: 1px solid rgba(244,63,94,0.25); color: #fb7185`(rose-400) | **注意**:若直接照抄浅色的 `#e11d48` 不变,对 slate-900/950 背景实测只有 ≈3.8:1,不达 4.5:1,必须换亮到 rose-400(≈5.4–6.6:1)才达标,这是本规范独立于三份候选方案计算出的修正 |
| `.ProseMirror pre`(围栏代码块) | `background: #f8f9fb; border: 1px solid #e8eaef` | `background: #0f172a`(slate-900); `border: 1px solid #1e293b` | |
| `.ProseMirror pre code` | `color: #24292e` | `color: #cbd5e1`(slate-300) | |
| `.milkdown-code-block`(Crepe 代码块外壳) | `background: #fafbfc; border: 1px solid #e2e5ea` | `background: #0f172a; border: 1px solid #1e293b` | |
| `.milkdown-code-block .tools`(工具栏) | `background: #f3f5f8; border-bottom: 1px solid #eceef2` | `background: #1e293b`(slate-800); `border-bottom: 1px solid #334155` | |
| `.language-button` | `background: #e8ebf0; color: #4b5563` | `background: #334155`(slate-700); `color: #cbd5e1` | hover `background: #dde1e8` → `background: #475569`(slate-600) |
| `.tools-button-group button` | `color: #6b7280` | `color: #94a3b8` | hover `background: #e2e5ea` → `background: #334155` |
| `.language-picker .list-wrapper`(语言选择下拉) | `background: #ffffff; border: 1px solid #e2e5ea; box-shadow: 0 8px 28px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)` | `background: #1e293b; border: 1px solid #334155; box-shadow: 0 8px 28px rgba(0,0,0,0.5), 0 2px 8px rgba(0,0,0,0.3)` | elevated 层级 |
| `.search-box`(语言搜索框) | `background: #f5f7fa; border: 1.5px solid #d1d5db` | `background: #0f172a; border: 1.5px solid #334155` | focus 态 `border-color: #6366f1`(indigo-500,**真实值,不是 blue**)`box-shadow: 0 0 0 3px rgba(99,102,241,0.12)` → 深色沿用同一 indigo,`box-shadow: 0 0 0 3px rgba(99,102,241,0.25)` |
| `.search-box .search-input`、`input` | `color: #1f2937` | `color: #e2e8f0`(slate-200) | placeholder `color: #9ca3af` → `#64748b`(slate-500) |
| `.language-list-item` | `color: #374151` | `color: #cbd5e1` | hover `background: #f0f2f5` → `background: #334155/60` |
| `.language-list-item.no-result` | `color: #9ca3af` | `color: #64748b` | |
| `.cm-editor`(CodeMirror 富交互代码块)、`.cm-gutters` | `background: #fafbfc; border-right: 1px solid #eceef2` | `background: #0f172a; border-right: 1px solid #1e293b` | |
| `.cm-content` | `caret-color: #6366f1` | `caret-color: #818cf8`(indigo-400,深色下亮一档更醒目) | |
| `.cm-lineNumbers .cm-gutterElement` | `color: #c0c7d0` | `color: #475569`(slate-600) | |
| `.cm-activeLine`、`.cm-activeLineGutter` | `background: rgba(99,102,241,0.04)` | `background: rgba(99,102,241,0.10)` | 深色下略提高不透明度才可见 |
| `.cm-selectionBackground` | `background: rgba(99,102,241,0.12)` | `background: rgba(99,102,241,0.25)` | |
| `.milkdown-code-block.selected` | `outline: 2px solid rgba(99,102,241,0.4)` | `outline: 2px solid rgba(129,140,248,0.5)`(indigo-400) | |
| `.ProseMirror blockquote` | `border-left: 4px solid #6366f1; background: #f5f3ff; color: #4b5563`(**真实是 indigo/violet 信息卡片,不是任何候选方案猜的纯蓝或中性灰**) | `border-left: 4px solid #818cf8`(indigo-400); `background: rgba(99,102,241,0.08); color: #cbd5e1` | 保留 indigo 身份,不要换成 rose 或中性灰——那会和三份候选方案一样搞错这个元素的真实语义 |
| `.ProseMirror a`(链接) | `color: #6366f1` | `color: #818cf8`(indigo-400,≈5.4:1 起) | hover 无显式规则(继承 underline),深色下可选 `text-decoration-color: rgba(129,140,248,0.4)` |
| `.ProseMirror hr` | `border-top: 2px solid #e5e7eb` | `border-top: 2px solid #1e293b` | |
| `.ProseMirror table th/td` | `border: 1px solid #d1d5db` | `border: 1px solid #334155` | |
| `.ProseMirror table th` | `background: #f9fafb` | `background: #1e293b` | |
| `.milkdown-container::-webkit-scrollbar-thumb` | `background: #d1d5db` | `background: #334155` | **注意**:这条规则的选择器带 `.milkdown-container` 前缀,优先级高于 `index.css` 里全局的 `::-webkit-scrollbar-thumb`(靠 CSS 变量驱动),两者不会自动同步,必须在本文件内单独写 `html.dark` 覆盖,否则编辑器内滚动条深色下依然是浅灰色 |
| `.milkdown-container::-webkit-scrollbar-thumb:hover` | `background: #9ca3af` | `background: #475569` | |
| `.editor-context-menu`(右键菜单) | `background: #ffffff; border: 1px solid #e5e7eb; box-shadow: 0 8px 24px rgba(0,0,0,0.12)` | `background: #1e293b; border: 1px solid #334155; box-shadow: 0 8px 24px rgba(0,0,0,0.5)` | elevated 层级 |
| `.editor-context-menu-item` | `color: #374151` | `color: #cbd5e1` | hover `background: #f3f4f6` → `background: #334155/60` |
| `.editor-context-menu-item.disabled` | `color: #9ca3af` | `color: #475569` | |
| `.editor-context-menu-separator` | `background: #e5e7eb` | `background: #334155` | |
| `.editor-context-menu-shortcut` | `color: #9ca3af` | `color: #64748b` | |

**工程注意事项**:

- `MilkdownEditor.tsx` 里加载状态文案用的是 React 内联样式 `style={{ color: '#94a3b8' }}`(slate-400),不是 className。这个颜色恰好在深浅两种背景下都有 ≥6.9:1,**不需要改动**——这是少数"深色下天然就对"的案例,不要为了统一而画蛇添足加逻辑判断。
- `nord.css`(Crepe 第三方主题)在 `milkdown-minimal.css` **之前**加载,后者选择器更长、优先级更高,基本能完全覆盖前者。深色新增规则同样要保证选择器长度/特异性不低于现有浅色规则(照抄现有选择器前缀 `.milkdown-container .milkdown .ProseMirror` 等即可),必要时对 Crepe 内部强制 `!important` 的属性(如 `.language-button { opacity: 1 !important; }`)保持同等 `!important`。
- 这次通读同时发现 `milkdown-minimal.css` 里浅色模式的颜色取值来自 Tailwind 的 **gray** 系(`#111827`/`#374151`/`#e5e7eb`/`#f9fafb`/`#d1d5db`),与应用其余组件统一使用的 **slate** 系并非完全同色相。这不是本次深色任务的必改项,但顺手把浅色 hex 也替换成对应 slate 十六进制(如 `#374151`→`#334155`,`#e5e7eb`→`#e2e8f0`)成本很低,能让编辑器与看板/侧栏在两个主题下都保持统一色相,建议一并做但不阻塞深色上线。

---

## 6. 专章:看板组件卡的层次与"左侧彩色强调边框"

**先澄清真实机制(避免重蹈两份候选方案臆造"每类组件一个固定身份色"系统的覆辙)**:

| 组件 | 真实左侧色条机制 | 深色处理 |
|---|---|---|
| **事件倒数**(`CountdownWidget.tsx`) | 每条目 `absolute left-0 w-1 rounded-full`,颜色取自用户为该条目选择的 `CountdownColor`(`amber/blue/rose/emerald/violet/slate` 六选一,存在 `COLOR_CLASSES.bar` 里) | 现状已是 `bar: 'bg-{color}-400 dark:bg-{color}-500'`(深色用更饱和一档),**保留此约定**,小色块面积小,饱和色在近黑背景上反而通透清晰。**不要**把"用户选色"改成"按阶段/状态固定一色"(两份候选方案都犯了这个错,且被 `v-board-countdown.png` 截图直接证伪——图里 D-25 是用户选的琥珀色、D-8 是灰色,并非阶段决定)。 |
| **任务视图**(`TasksWidget.tsx`) | 每条目 `absolute left-0 w-[3px]`,颜色 = `STATUS_CONFIG[task.status].dot`,按状态(`todo`=slate-400,`doing`=amber-400,`blocked`=rose-400,`done`=emerald-400)固定,不是用户可选 | 追加 `dark:bg-{color}-500`(与 Countdown 同一"深色更饱和一档"规则),如 `dot: 'bg-slate-400 dark:bg-slate-500'`、`'bg-amber-400 dark:bg-amber-500'` 等。 |
| **待办事项**(`TodosWidget.tsx`) | 分组标签小圆点,颜色来自 `GROUP_COLORS = ['#f59e0b','#3b82f6','#10b981','#8b5cf6','#ec4899','#06b6d4']` 按分组索引轮转(**运行时内联 `style={{backgroundColor}}`,不是 Tailwind 类**,含 pink/cyan 两色,不在五个强制强调色之内) | 见 §6.1 例外处理,这是唯一一处 CSS `dark:` 类完全无法覆盖的场景。 |
| **日历**(`CalendarWidgetNew.tsx`) | **没有**左侧色条,只有格子填充色(选中态/今天态)和事项列表前的小圆点 | 见 §7。 |
| **RSS 资讯**(`RssFeedWidget.tsx`) | **没有**左侧色条,只有品牌图标 `text-orange-400` 和来源/分类文字标签 | 见 §8。 |

### 6.1 TodosWidget 分组色 —— 唯一需要 JS 而非纯 CSS 的例外

`GROUP_COLORS` 是运行时计算出的字面 hex 值、通过内联 `style` 赋给 DOM,`dark:` 前缀对内联样式完全无效。深色下有两种真实可行的处理方式,**建议采用方案 A**:

- **方案 A(推荐,改动最小)**:保留浅色 6 色不变,只修正"分组激活态胶囊"这一处的文字颜色——现状激活态是 `text-white` 配纯色底(`style={{ backgroundColor: getGroupColor(...) }}`),与全应用"实心填充配白字"的系统性问题同源。由于底色是内联 style 无法用 `dark:` 覆盖文字,需要在组件里让文字颜色也做一次 `isDark`(从 `useAppStore` 读取)条件判断,深色下改为 `style={{ color: '#020617' }}`(slate-950)而不是 Tailwind 类 `text-white`。这是本规范里唯一要求写一行 JS 条件逻辑而非只改 className 的地方,请在实施任务里单独标注,不要漏掉。
- **方案 B(不推荐,改动更大)**:让 `GROUP_COLORS` 数组本身按 `isDark` 派生两套 hex(深色用各自的 400 档,如 `#fbbf24/#60a5fa/#34d399/#a78bfa/#f472b6/#22d3ee`),规则更彻底但改动面更大,仅在方案 A 上线后如果视觉效果不理想时再考虑。
- 小圆点装饰(非激活态,`h-1.5 w-1.5` 之类)本身面积小、不承载文字,现状颜色在深色卡片背景上对比度普遍足够(非文字 UI 对象只需 3:1),**不需要改动**。

### 6.2 WidgetCard.tsx(组件卡通用外壳)

现状:`rounded-2xl border border-slate-200/60 bg-white shadow-sm hover:shadow-md`,标题 `text-slate-800`,副标题 `text-slate-400`,拖拽手柄/关闭按钮 `text-slate-300`,key 徽标 `bg-slate-50 text-slate-400`——**零 `dark:` 类**,是深色改造的第一优先级文件(与 `AppLayout.tsx`、`Dashboard.tsx`、`BoardView.tsx` 并列全局曝光率最高的缺口)。

对应深色类(直接套用 §3 总表):

```
外壳: dark:border-slate-800 dark:bg-slate-900 dark:shadow-lg dark:shadow-black/30
      dark:hover:shadow-lg dark:hover:border-slate-700  (阴影常驻,hover 只强化描边)
标题(h2): dark:text-slate-100
副标题(p): dark:text-slate-400
拖拽手柄/关闭按钮: dark:text-slate-600 dark:hover:text-slate-400
key 徽标: dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200
```

`RssFeedWidget.tsx` **没有使用** `WidgetCard.tsx`,而是自己重新实现了一份几乎一样的卡片壳(`rounded-2xl border border-slate-200/60 bg-white shadow-sm` + 独立的头部/分隔线/拖拽手柄),深色处理时这两处都要改,不要以为改了 `WidgetCard.tsx` 就覆盖了 RSS 卡片。

---

## 7. 专章:日历"今天"高亮

`CalendarWidgetNew.tsx` 里"选中日期"与"今天"是两个独立状态,不要混为一谈:

| 状态 | 现状类 | 问题 | 深色类 |
|---|---|---|---|
| **选中日期**(含"今天恰好被选中"的默认情形,即截图 `v-dashboard.png` 里的"7") | `bg-amber-500 font-semibold text-white shadow-sm` | 白字对比度 ≈2.15:1,系统性 bug 的又一实例 | `dark:bg-amber-500 dark:text-slate-950 dark:font-semibold dark:shadow-none`(阴影在深色画布上意义不大,可去掉) |
| **今天但未被选中** | `bg-amber-50 font-medium text-amber-600` | 无 dark 类 | `dark:bg-amber-500/15 dark:text-amber-400 dark:font-medium` |
| **普通日期** | `text-slate-600 hover:bg-slate-100` | 无 dark 类 | `dark:text-slate-300 dark:hover:bg-slate-800/60` |
| **有事项的日期小圆点**(未选中) | `bg-amber-400` | 无 dark 类 | `dark:bg-amber-500` |
| **事项列表行**(选中日期下方) | `hover:bg-slate-50`,圆点 `bg-amber-400`,文字 `text-slate-700` | 无 dark 类 | `dark:hover:bg-slate-800/60`,圆点 `dark:bg-amber-500`,文字 `dark:text-slate-300` |
| **月份导航箭头** | `text-slate-400 hover:bg-slate-100 hover:text-slate-600` | 无 dark 类 | `dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300` |
| **添加事项输入框/按钮** | `border-slate-200 focus:border-amber-400` / `bg-amber-500 text-white` | 输入框走标准 input token;按钮同样是白字 bug | 输入框见 §3 总表;按钮 `dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400` |

---

## 8. 专章:RSS 资讯 与 事件倒数 徽标 / 彩色边框

### 8.1 RSS 资讯(`RssFeedWidget.tsx`)

需要提醒:当前源码里 `item.category` 渲染为**无样式纯文字**(`<span>{item.category}</span>`),`item.source` 才是唯一有徽标底色的元素(`bg-slate-100 px-1.5 py-0.5 text-slate-500`)。但四张真实截图(尤其 `v-board-countdown.png`)显示的资讯列表里,"AI精选"与"媒体资讯/人工智能/软件编程"两个标签**都**呈现为独立的胶囊徽标(前者偏暖、后者中性灰),与当前 `RssFeedWidget.tsx` 源码的渲染结果对不上——这可能是截图取自稍有出入的构建版本,也可能是后续要补的样式债。本规范按"这两个标签都应该是徽标"的截图预期给出深色 token,实施时请对照当时的实际组件结构确认落点(`source` 字段现有徽标 or 待补的 `category` 徽标),但配色公式不变:

| 元素 | 现状 | 深色类 |
|---|---|---|
| 卡片头部分隔线 | `border-b border-slate-100` | `dark:border-b dark:border-slate-800` |
| 品牌图标(Rss) | `text-orange-400` | `dark:text-orange-400`(数值不变,对暗背景足够清晰,可选升到 `dark:text-orange-300`) |
| 拖拽手柄 | `text-slate-300 hover:text-slate-500` | `dark:text-slate-600 dark:hover:text-slate-400` |
| 刷新/设置图标 | `text-slate-400 hover:bg-slate-100 hover:text-slate-600` | `dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300` |
| 来源标签(`item.source`,现状唯一真实徽标) | `bg-slate-100 text-slate-500` | 通用来源:`dark:bg-slate-800 dark:text-slate-400`;若来源被标记为"精选/AI"一类特殊来源,用 `dark:bg-amber-500/20 dark:text-amber-300` | 
| 分类标签(`item.category`,截图预期但当前无样式) | 无 | 若后续补齐样式,统一走中性徽标 `dark:bg-slate-800 dark:text-slate-400 dark:border dark:border-slate-700`,不与来源标签的琥珀强调混淆 |
| 资讯条目标题 | `text-slate-700 group-hover:text-blue-600` | `dark:text-slate-300 dark:group-hover:text-blue-400` |
| 资讯摘要 | `text-slate-400` | `dark:text-slate-400`(数值不变) |
| 时间戳 | `text-slate-300` | `dark:text-slate-500` |
| 条目分隔线 | `border-b border-slate-50` | `dark:border-b dark:border-slate-800/60` |
| 条目 hover | `hover:bg-blue-50/40` | `dark:hover:bg-blue-500/10` |
| 空状态图标/文字 | `text-slate-400` | `dark:text-slate-500` |
| "立即加载"按钮 | `bg-blue-50 text-blue-600 hover:bg-blue-100` | `dark:bg-blue-500/15 dark:text-blue-400 dark:hover:bg-blue-500/25` |
| 设置面板(内嵌,非 Modal):源行 | `bg-slate-50` | `dark:bg-slate-800/60` |
| 新增来源输入框 | `border-slate-200 focus:border-blue-300` | `dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400` |
| Agent 图标(Bot) | `text-violet-500` | `dark:text-violet-400` |
| Agent 开关胶囊(启用) | `bg-emerald-50 text-emerald-600 hover:bg-emerald-100` | `dark:bg-emerald-500/15 dark:text-emerald-400 dark:hover:bg-emerald-500/25` |
| Agent 开关胶囊(停用) | `bg-slate-100 text-slate-400 hover:bg-slate-200` | `dark:bg-slate-800 dark:text-slate-500 dark:hover:bg-slate-700` |
| "立即执行一次"按钮 | `bg-violet-50 text-violet-600 hover:bg-violet-100` | `dark:bg-violet-500/15 dark:text-violet-400 dark:hover:bg-violet-500/25` |

### 8.2 事件倒数(`CountdownWidget.tsx`)

真实四态徽标机制(`ddayClass`,已在 §0 勘误里指出两份候选方案篡改了这个逻辑):

| 阶段 | 现状类 | 问题 | 深色类 |
|---|---|---|---|
| **D-day(就是今天)** | `` `${colorClasses.dot} text-white` ``,即用户所选色的 `-500` 实心底 + 白字 | 6 色中 5 色不达标(amber 2.15、blue 3.68、rose 3.67、emerald 2.54、violet 4.23,仅 slate 4.76 险过) | 保留用户选色不变,只把文字换成 `dark:text-slate-950`(六色统一 ≥4.5:1,见 §12),即 `` `${colorClasses.dot} text-white dark:text-slate-950` `` |
| **未来事件** | `` `${colorClasses.badgeBg} ${colorClasses.badgeText}` ``,已含 `dark:bg-{c}-500/20 dark:text-{c}-300` | 现状已正确 | 保留不变 |
| **已过期** | `bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-400` | 现状已正确 | 保留不变 |
| **置顶整卡氛围** | `border-amber-200 bg-amber-50/40 dark:border-amber-800/60 dark:bg-amber-500/10` | 现状已正确,是全卡片里少数允许大面积上色的状态 | 保留不变,不扩散到非置顶行 |
| 左侧色条 | `bar: 'bg-{c}-400 dark:bg-{c}-500'` | 现状已正确 | 保留不变 |
| 输入框/日期选择器 | 已有 `dark:` 类 | 现状已正确 | 保留,补充 `dark:focus:ring-2 dark:focus:ring-amber-500/25`(增强) |
| "从日历导入"面板 | `border-blue-200 bg-blue-50/50 dark:border-blue-800/60 dark:bg-blue-500/10` | 现状已正确 | 保留不变 |
| 置顶/删除 hover | `dark:hover:bg-amber-500/10`、`dark:hover:bg-rose-500/10` | 现状已正确,是"琥珀稀缺原则"里被允许保留的局部强调 | 保留不变 |
| 颜色选择器选中环 | `ring-slate-400 ring-offset-white dark:ring-slate-500 dark:ring-offset-slate-800` | 现状已正确 | 保留不变 |

---

## 9. 专章:模态 / Toast / 下拉菜单

### 9.1 Modal(统一走 elevated 层级,不是 card 层级)

现状 `SettingsModal.tsx` 主体已经是 `dark:bg-slate-800`(elevated),这是全仓库里对话框的正确范式,**其余所有 Modal 必须与之保持一致的层级**,不要有的用 800、有的用 900:

| Modal | 现状 | 深色类 |
|---|---|---|
| `SettingsModal.tsx` 主体 | `bg-white shadow-2xl dark:bg-slate-800` | 已正确,保留;补充 `dark:shadow-2xl dark:shadow-black/50` |
| `SettingsModal.tsx` 左侧导航 | `bg-slate-50/60 dark:border-slate-700 dark:bg-slate-900/40` | 已正确,保留 |
| `SettingsModal.tsx` StatTile 次要标签 | `text-slate-400 dark:text-slate-500` | **真实存在的 AA 失败**:`dark:text-slate-500` 对设置弹窗内容区背景(≈slate-800 附近)实测仅 ≈3.1–3.4:1,不达 4.5:1 | 改为 `dark:text-slate-400`(同背景下 ≈5.7–6.9:1) |
| `SettingsModal.tsx` About 区 "N" 品牌图标 | `bg-amber-500 text-white shadow-sm` | 白字 bug 同款 | `dark:bg-amber-500 dark:text-slate-950` |
| `SettingsModal.tsx` RSS 开关(Toggle) | 轨道 `bg-amber-500`(启用)/`bg-slate-300 dark:bg-slate-600`(停用),圆钮 `bg-white shadow` | 启用态圆钮白色对 amber-500 轨道对比度弱(圆钮是图形对象,建议达 3:1,现仅 ≈2.15:1) | 轨道启用态不变(`bg-amber-500` 作为大面积色块本身不需要文字对比度);圆钮追加 `dark:ring-1 dark:ring-slate-950/20 dark:shadow-black/40` 增加自身边界可辨识度,不改变白色本体 |
| `Sidebar.tsx` "整理到哪个分类"弹窗 | `bg-black/20` 遮罩 + `bg-white border-slate-200 shadow-xl` 主体,**零 `dark:` 类** | 未被任何候选方案提及的真实缺口 | 遮罩 `dark:bg-black/60`;主体 `dark:border-slate-700 dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50`;标题 `dark:text-slate-100`;选项 `dark:text-slate-300 dark:hover:bg-slate-700/50`;"取消"按钮 `dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-700/50` |
| `RenameModal.tsx` | `bg-black/30 backdrop-blur-sm` 遮罩(已带 blur)+ `bg-white border-slate-200 shadow-2xl` 主体,**零 `dark:` 类** | | 遮罩 `dark:bg-black/60 dark:backdrop-blur-sm`(blur 已有,只补透明度);主体 `dark:border-slate-700 dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50`;标题 `dark:text-slate-100`;label `dark:text-slate-300`;输入框走标准 input token 但 focus 用 blue(现状即用 `focus:border-blue-500`,深色对应 `dark:focus:border-blue-400 dark:focus:ring-2 dark:focus:ring-blue-400/20`);错误文字 `dark:text-red-400`;"确认"按钮 `bg-blue-500 text-white` → `dark:bg-blue-500 dark:text-slate-950` |
| `BoardPresetPicker.tsx` | `bg-black/40` 遮罩 + `bg-white shadow-xl` 主体,**零 `dark:` 类** | | 遮罩 `dark:bg-black/60`;主体 `dark:bg-slate-800 dark:shadow-2xl dark:shadow-black/50`;标题 `dark:text-slate-100`;预设卡片未选中 `dark:border-slate-700 dark:hover:border-slate-600`,选中 `dark:border-amber-500 dark:bg-amber-500/10`,图标未选中 `dark:text-slate-500` 选中 `dark:text-amber-400`;"创建"按钮 `dark:bg-amber-500 dark:text-slate-950` |

### 9.2 下拉菜单

| 下拉 | 现状 | 深色类 |
|---|---|---|
| `BoardView.tsx` `AddWidgetMenu`(添加组件) | `rounded-xl border border-slate-200 bg-white py-1 shadow-lg`,**零 `dark:` 类** | `dark:border-slate-700 dark:bg-slate-800 dark:shadow-xl dark:shadow-black/40 dark:ring-1 dark:ring-white/5`;标题文字 `dark:text-slate-500`;菜单项 `dark:hover:bg-slate-700/50`,主文字 `dark:text-slate-300`,副文字 `dark:text-slate-500`,图标 `dark:text-slate-500` |
| Milkdown 编辑器右键菜单、代码块语言选择下拉 | 见 §5 表格(原生 CSS,不是 Tailwind 类) | 见 §5 |

### 9.3 Toast(`Toast.tsx`)

现状用的是 `green`/`red`/`blue`/`amber` 四色族(不是应用其余组件常用的 `emerald`/`rose`),**零 `dark:` 类**,`bg-{c}-50 border-{c}-200 text-{c}-800` 结构:

```
success: dark:bg-green-500/10 dark:border-green-500/30 dark:text-green-400
error:   dark:bg-red-500/10   dark:border-red-500/30   dark:text-red-400
info:    dark:bg-blue-500/10  dark:border-blue-500/30  dark:text-blue-400
warning: dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-400
图标色(iconStyles) 对应改为同色系 -400 档
关闭按钮 hover:bg-black/5 → dark:hover:bg-white/10
容器阴影 shadow-lg → dark:shadow-xl dark:shadow-black/40
```

不建议借这次深色改造顺手把 `green/red` 统一成 `emerald/rose`(那是浅色语义改动,超出本规范范围),两套色族并存,各自在深色下有独立、验证过的映射即可。

---

## 10. 逐文件改造清单(全仓库 grep 验证,按优先级排序)

**零 `dark:` 覆盖、需要新增(已按曝光率排序)**:

1. `src/renderer/src/components/AppLayout.tsx` —— 顶部标题栏,四张截图全部可见,全局曝光率最高。根容器 `bg-[#fafafa]` → `dark:bg-slate-950`;标题栏 `bg-white/90 backdrop-blur border-slate-200/80` → `dark:bg-slate-900/90 dark:backdrop-blur dark:border-slate-800`;"NewMD" 文字 `text-slate-700` → `dark:text-slate-300`;侧栏折叠/最小化/最大化按钮 `text-slate-400/500 hover:bg-slate-100` → `dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300`;关闭按钮 hover 态 `hover:bg-rose-100 hover:text-rose-600` → `dark:hover:bg-rose-500/20 dark:hover:text-rose-400`。
2. `src/renderer/src/pages/Dashboard.tsx` —— 工作台本体。根 `bg-gradient-to-br from-slate-50 to-slate-100/50` → `dark:from-slate-950 dark:to-slate-900/50`;标题 `text-slate-900` → `dark:text-slate-100`,描述 `text-slate-600` → `dark:text-slate-300`;两张卡片(看板/最近文档)走 §3 cardBg;"新建"按钮(×2,`bg-amber-500 text-white` 与 `bg-blue-500 text-white`)→ `dark:bg-amber-500 dark:text-slate-950` / `dark:bg-blue-500 dark:text-slate-950`;空状态、列表行、"添加组件"虚线胶囊按 §3/§4 常规映射。
3. `src/renderer/src/pages/BoardView.tsx` —— 看板页。"添加组件"按钮(`bg-amber-500 text-white`)→ 同上白字 bug 修正;`AddWidgetMenu` 下拉见 §9.2;头部/锁定按钮/刷新按钮/空看板占位按常规映射;错误态 `text-rose-600` → `dark:text-rose-400`。
4. `src/renderer/src/components/widgets/WidgetCard.tsx` —— 见 §6.2。
5. `src/renderer/src/components/widgets/RssFeedWidget.tsx` —— 见 §8.1(注意它不复用 WidgetCard,是独立卡片壳)。
6. `src/renderer/src/components/widgets/TasksWidget.tsx` —— `STATUS_CONFIG` 四态追加 `dark:bg-{c}-500` 圆点、`activeBg` 追加对应 `dark:border-{c}-500 dark:bg-{c}-500/15 dark:text-{c}-400 dark:shadow-none`;"新任务"渐变按钮(`from-amber-500 to-orange-500 text-white`)→ 追加 `dark:text-slate-950`;"Agent 同步"按钮/标签/textarea 均为 **indigo**,走 §3 indigo 映射;"整理"按钮 emerald 走标准映射;任务卡片/进度条/空状态按常规映射。
7. `src/renderer/src/components/widgets/CalendarWidgetNew.tsx` —— 见 §7。
8. `src/renderer/src/components/widgets/TodosWidget.tsx` —— 见 §6.1(含唯一的 JS 例外);"全部"标签(`bg-amber-500 text-white shadow-amber-200`)→ `dark:text-slate-950 dark:shadow-none`;输入框/添加按钮/进度条/勾选框按常规映射。
9. `src/renderer/src/pages/Editor.tsx` —— 根 `bg-white` → `dark:bg-slate-950`;头部/尾部渐变见 §4 速查表;标题 `text-slate-800` → `dark:text-slate-100`;保存/弹出按钮按钮 hover 走 blue/slate 常规映射;字数统计 `text-slate-500/300` 按常规映射。
10. `src/renderer/src/components/MilkdownEditor.tsx`、`src/renderer/src/styles/milkdown-minimal.css` —— 见 §5(唯一需要写原生 CSS 而非 className 的文件)。
11. `src/renderer/src/components/Toast.tsx` —— 见 §9.3。
12. `src/renderer/src/components/RenameModal.tsx`、`src/renderer/src/components/BoardPresetPicker.tsx` —— 见 §9.1。
13. `src/renderer/src/components/Sidebar.tsx`(补齐,非新增)—— 现有 4 处 `dark:` 只覆盖页脚;**根 `<aside>` 本身、"看板总览"入口、看板/笔记列表选中态与 hover、文档库分区标题/计数徽标、"整理到哪个分类"弹窗、最近文件列表全部是 0 覆盖**,需要补齐:根容器见 §3 sidebarBg;"看板"分区选中态 `bg-amber-50 text-amber-800` → `dark:bg-amber-500/15 dark:text-amber-300`;"笔记"分区选中态 `bg-blue-50 text-blue-800` → `dark:bg-blue-500/15 dark:text-blue-300`;"文档库"标题/图标 `text-emerald-500` → `dark:text-emerald-400`,计数徽标 `bg-emerald-50 text-emerald-600` → `dark:bg-emerald-500/20 dark:text-emerald-300`;各类 hover 均为 `dark:hover:bg-slate-800/60`;通用文字/图标按 §4 速查表。
14. `src/renderer/src/pages/StandaloneEditor.tsx` —— 独立编辑器窗口(无侧边栏),结构与 `Editor.tsx` 高度相似,同一套头部/尾部/编辑器映射直接套用。
15. `src/renderer/src/components/EditorHeader.tsx`、`src/renderer/src/components/EditorFooter.tsx` —— 未逐行核对,但从命名和引用关系看是编辑器头尾部的可复用片段,实施时按 `Editor.tsx` 已给出的头尾部映射对齐,避免和 `Editor.tsx` 内联的头尾部样式产生两套不一致的深色表现。
16. `src/renderer/src/components/SaveStatusIndicator.tsx` —— 用 `green-600/50`、`red-600/50`,走 §4 速查表里 red/green 独立映射行。
17. 其余零覆盖的次要 widget(`RemindersWidget.tsx`、`MemoWidget.tsx`、`WeatherWidget.tsx`、`CustomViewWidget.tsx`、`RecentFilesWidget.tsx`)—— 未逐一精读,但结构上均复用 `WidgetCard.tsx` 外壳,内部文字/边框/hover 按 §3/§4 总表机械套用即可;`WeatherWidget.tsx` 含 indigo 用法,注意走 indigo 映射而非误判成 blue。
18. `src/renderer/src/components/ArticleReader.tsx` —— RSS 文章阅读器弹层,未逐行核对,按 elevated 层级(Modal/浮层)处理。
19. `src/renderer/src/pages/Home.tsx` —— 未逐行核对,若为路由占位文件请确认是否仍在使用;如在使用按页面级 appBg 处理。

**已有正确 `dark:` 实现、直接保留、不要重做**:`CountdownWidget.tsx` 全部、`SettingsModal.tsx` 全部(除 §9.1 表格中明确标出的 StatTile 文字与 About 品牌图标两处修正)、`Sidebar.tsx` 页脚区域。

**确认为死代码、忽略、不要花时间**:`src/renderer/src/styles/milkdown.css`、`src/renderer/src/components/Layout.tsx`、`src/renderer/src/components/TodoWidget.tsx`(单数)、`src/renderer/src/components/CalendarWidget.tsx`(旧版,非 `CalendarWidgetNew.tsx`)。

---

## 11. 关键对比度自检结论

> 全部数字由本次复核使用 WCAG 2.1 相对亮度公式,对 `node_modules/tailwindcss@3.4.19` 实际色值重新编程计算(脚本逻辑:sRGB→线性化→相对亮度→`(L1+0.05)/(L2+0.05)`),不是抄三份候选方案的自报数字;交叉比对后,候选方案里 95% 以上的数字在合理误差范围内一致,下面只列出**结论性数字**和**订正点**。

**文字对比度(均为深色下、对 `slate-900` 卡片背景 / `slate-950` 画布背景两组数值)**:

| 档位 | 对 slate-900 | 对 slate-950 | 对 slate-800(弹层) | 结论 |
|---|---|---|---|---|
| `text-slate-100`(标题) | 16.30:1 | 18.41:1 | 13.35:1 | AAA,全部达标 |
| `text-slate-300`(正文) | 12.02:1 | 13.59:1 | 9.85:1 | AAA |
| `text-slate-400`(次要) | 6.96:1 | 7.87:1 | 5.71:1 | AAA/AA,达标 |
| `text-slate-500`(仅限 placeholder/disabled) | 3.75:1 | ≈4.2:1 | 3.07:1 | **不达 4.5:1**,规范已限定使用场景 |
| `text-slate-600` | 2.36:1 | ≈2.6:1 | 1.93:1 | **明确不可用于任何文字**,仅限纯装饰不透明度更低场景需再三方核实(建议干脆不用于文字) |

**实心填充 + 文字色(六个强调色逐一验证,不是只测 amber 一个再"预期其余同构")**:

| 强调色 | `-500` 底 + 白字 | `-500` 底 + `slate-950` 字 | 结论 |
|---|---|---|---|
| amber | 2.15:1 FAIL | **9.39:1** | 必须换字色,现状至少 8 处真实代码存在此 bug |
| blue | 3.68:1 FAIL(仅够非文字 3:1) | **5.48:1** | 必须换字色 |
| rose | 3.67:1 FAIL | **5.49:1** | 必须换字色 |
| emerald | 2.54:1 FAIL | **7.95:1** | 必须换字色 |
| violet | 4.23:1 FAIL(接近但不够) | **4.76:1** | 必须换字色,换后余量六色最薄,建议实施后肉眼复查 |
| indigo | 4.47:1 FAIL(压线不过) | **4.52:1** | 必须换字色,换后余量同样偏薄,建议肉眼复查 |

**结论:"实心填充统一配 `dark:text-slate-950`"这一条规则,对全部六个强调色都能一次性、无例外地把不达标的白字问题拉到 AA 以上**,这是本规范能给出的、对实施最友好的一条机械规则——不需要逐色判断,写一次全局替换即可。

**柔和徽标公式**(`{color}-500/20` 叠加在 `slate-900`/`slate-800` 背景上形成的实际混合色,再叠 `{color}-300` 文字):

| 强调色 | 对 slate-900 混合底 | 对 slate-800 混合底 |
|---|---|---|
| amber | 8.67:1 | 7.07:1 |
| blue | 7.64:1 | 6.23:1 |
| rose | 7.69:1 | 6.39:1 |
| emerald | 8.45:1 | 6.82:1 |
| violet | 7.69:1 | 6.36:1 |
| indigo | 7.15:1 | 5.91:1 |

六色全部 AA 以上、多数 AAA,现状 `CountdownWidget.tsx` 已验证的公式(`bg-{c}-500/20 dark:text-{c}-300`)可以放心推广到侧边栏分区、RSS 标签等所有柔和徽标场景,indigo 同构适用。

**边框的诚实结论(本规范认为最重要的一条自检,直接对应三份评审共同的 mustFix)**:

| 边框 | 对 slate-900 | 对 slate-800 | 是否达 WCAG 1.4.11 的 3:1 |
|---|---|---|---|
| `border-slate-800`(装饰性发丝边,默认) | 1.22:1 | — | 不达标,**设计意图如此**(见纪律 5) |
| `border-slate-700`(功能性边框,默认) | 1.72:1 | 1.41:1 | **不达标** |
| `border-slate-600`(曾考虑的折中档位) | 2.36:1 | 1.93:1 | 仍不达标,不足以解决问题,故未采用为默认值 |
| `border-slate-500`(严格合规可选升级档) | 3.75:1 | 3.07:1 | **达标** |
| `focus:border-amber-500`(不透明,焦点态) | 8.31:1 | 6.81:1 | 达标,大幅超过 |
| `focus:border-amber-500/60`(半透明,**不采用**) | 实测叠加后 ≈3.7–3.9:1 | 同量级 | 压线,不稳健,规范明确禁止半透明焦点边框 |

**本规范的立场**:功能性边框默认维持 `slate-700`(理由:与现状已上线、被两份评审认可为"最佳实践"的 `CountdownWidget.tsx`/`SettingsModal.tsx` 保持一致,且 GitHub/Linear/Vercel 同样普遍不在静止态输入框上达到 3:1,是有先例的行业惯例),**不假装它已经合规**——上表如实记录 1.72:1 的真实数字;唯一被要求无条件达标的是 focus 态(已解决,8.31:1);需要满足审计级 1.4.11 合规的团队,有文档记录的 `slate-500` 升级路径可用。这是"诚实标注已知差距"而不是"号称处处合规"的立场,呼应美学评审对"名实不符"的警惕——本规范里没有一处宣称达标但实际没做到。

**背景阶梯的诚实结论**:`slate-950/900/800` 三级之间纯色差本身很小(`slate-900` vs `slate-950` ≈ 1.4:1 量级,`slate-800` vs `slate-900` ≈1.2:1),层次感主要靠描边 + 阴影 + `ring` 高光共同建立,不是靠背景色本身的对比度——这与 Warm Ink 方案里 `stone` 系(1.13–1.15:1)、Elevated Glass 方案里 `zinc` 系(1.19–1.34:1)是同一量级的"深色 UI 通性",不是 slate 独有的缺陷,三个候选基座在这一点上没有本质差异,不构成选择依据。

---

## 12. 明确排除在本规范之外的事项(超出"深色主题"范围,留给后续任务)

- **浅色模式下同样存在的 `bg-amber-500 text-white` 等对比度 bug**(如 `Dashboard.tsx`、`BoardView.tsx`、`CalendarWidgetNew.tsx`、`SettingsModal.tsx`、`TodosWidget.tsx`、`TasksWidget.tsx` 里的实心 amber/blue 按钮在浅色模式下同样只有 2–4:1)——这是浅色模式的既有缺陷,本规范只负责保证深色模式下这些元素不重蹈覆辙(通过新增 `dark:text-slate-950` 覆盖解决深色一侧),浅色一侧的同款按钮是否要一并修正需要产品侧另行决策,不在"深色主题设计规范"授权范围内。
- **`rose`/`red`、`emerald`/`green` 两套色族并存的历史不一致**——已在 §0/§4 说明,建议后续单开浅色清理任务统一,深色规范只负责给两套色族分别配齐深色映射,不做取舍合并。
- **RSS `item.category` 徽标样式缺失(截图与当前源码不符)**——已在 §8.1 说明,深色 token 已按截图预期给出,但补齐该徽标本身的浅色样式是一个独立的功能改动,不在深色规范范围内。
- **TodosWidget 分组色的 JS 条件逻辑改动**——已在 §6.1 说明为唯一的例外,具体代码改动建议在"深色主题全量改造"任务里作为一个单独的 checklist 项,而不是假设它能像其余文件一样只靠加 `dark:` 类解决。
- **`@tailwindcss/vite: ^4.0.0` 死依赖**——不影响本规范任何结论(v3.4.19 才是实际生效版本),是否要从 `package.json` 移除是工程卫生问题,建议顺手清理但不阻塞深色上线。
