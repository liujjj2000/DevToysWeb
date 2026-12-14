# DevToysWeb 中文（i18n）支持评估与实施计划

> 状态：评估完成，待实施。对应 README Todo 中的 "Support i18n"。

## 1. 现状调查结论

**项目当前没有任何中文版本，也没有任何 i18n 基础设施**：

- 全部 UI 文案硬编码为英文，散布在约 30 个文件中
- 无 i18n 库依赖（package.json 中无 react-intl / i18next / lingui 等）
- 无语言切换入口（设置页目前只有主题切换）
- 无 `lang` 属性管理（`root.tsx` 中 `<html lang="en">` 写死）
- 字体仅自托管了 latin 子集（Inter / JetBrains Mono），**不含中文字形**

## 2. 需要翻译的文案清单（按来源分类）

| 类别 | 位置 | 数量级 | 说明 |
|---|---|---|---|
| 工具注册表 | `app/config/tools.ts` | 5 组 + 11 个工具 × (shortTitle / longTitle / description / keywords) | ★ 侧边栏、首页卡片、搜索结果、页面 meta 全部由此驱动，**改一处全局生效** |
| 站点配置 | `app/config/site.ts` | description | meta / OG 标签 |
| 通用组件 | `app/components/control-buttons/*`、`tool-card(s)`、`page-section` 等 | ~10 条 | Copy / Paste / Clear / Load a file 等 |
| 布局 | `app/layout/*`（sidebar、search-bar、theme-toggle、site-header） | ~10 条 | 搜索占位符、sr-only 无障碍文本等 |
| 工具页面 | `app/routes/**` 各 `*.tsx` | ~60 条 | Configuration / Input / Output / Indentation / On / Off / Decimal / Hexadecimal 等标题与标签 |
| 工具逻辑层 | `text/+inspector/lib.ts` 等 | ~6 条 | 大小写转换模式名（Sentence case 等）——注意这些是**功能语义**，需决定翻译还是保留 |
| 路由 meta | `utils/meta.ts` + 各页面 `meta` 导出 | 模板 | 页面标题拼接规则（`X - DevToysWeb`）需本地化 |

估算总量：**约 120~150 条文案**，规模可控。

## 3. 技术难点与风险

1. **SEO 与静态预渲染的矛盾（最大难点）**
   - 项目是 `ssr: false` 的纯静态 SPA，构建时预渲染所有页面，且 meta 里有 `googlebot: index`
   - 若中文只靠客户端切换，爬虫抓到的永远是英文内容
   - 可选方案：
     - A. **URL 前缀方案**（`/zh/...`）：每种语言各预渲染一份，SEO 最优，但路由结构大改（自动路由 + `+` 私有目录约定都要适配），工作量最大
     - B. **客户端切换 + localStorage**：工作量小，但中文页面无独立 URL、SEO 不受益
     - C. **查询参数/子域名**：折中，Firebase Hosting 配置需调整
2. **字体**：latin 子集字体不含中文字形，切中文后会回退系统字体，观感不一致。需引入中文 webfont（全量中文字体 5MB+，不建议）或接受系统字体回退（推荐，配合 `font-family` 回退链）
3. **搜索关键词**：`tools.ts` 的 `keywords` 供 fuse.js 匹配，中文界面下用户会搜中文词，keywords 需要双语或按语言切换
4. **功能语义文案**：大小写模式名（PascalCase、snake_case 等）、JSON/YAML/Base64 等技术术语建议保留英文，只翻译描述性文字
5. **无障碍文本**：大量 `aria-label` / `sr-only` 也需同步翻译，否则中文界面下读屏体验割裂
6. **换行符问题**：仓库当前 biome check 因 CRLF 报 95 个格式错误（既有问题），大规模改文件前建议先统一换行符，否则 diff 会被污染

## 4. 方案选型建议

**推荐：方案 B（客户端切换）先行，方案 A（URL 前缀）作为二期。**

理由：项目是个人工具站、无后端、文案量小；先用最小成本交付中文体验，验证文案质量后再投入 SEO 改造。

技术选型：

- **不引入重型 i18n 库**。文案量小且以静态字符串为主，推荐轻量方案：
  - `app/i18n/` 目录：`en.ts` / `zh.ts` 两个消息文件（typed key 对象，天然类型安全）
  - `useLocale()` hook：状态存 localStorage，默认跟随 `navigator.language`
  - `t()` 函数：直接取对象属性，无需插值引擎（少量带参文案用模板函数）
- 若后续文案量增长或需要复数/插值，再迁移到 `react-intl` 或 `@lingui/react`

## 5. 实施计划（分四个阶段）

### 阶段 0：前置清理（0.5 天）

- [ ] 解决 CRLF/LF 问题（`.gitattributes` + `biome check --write`），保证后续 diff 干净
- [ ] 确定术语表：技术术语保留英文（JSON、YAML、Base64、JWT、UUID、PascalCase 等），建立中英对照表

### 阶段 1：i18n 基础设施（1 天）

- [ ] 新建 `app/i18n/`：`messages/en.ts`、`messages/zh.ts`（相同结构、类型从 en 推导）
- [ ] 新建 `app/i18n/use-locale.ts`：locale 状态 + localStorage 持久化 + 默认跟随浏览器语言
- [ ] 新建 `app/i18n/index.ts`：导出 `useTranslation()`（返回 `t` 函数）
- [ ] `root.tsx`：`<html lang>` 随 locale 动态更新
- [ ] 设置页新增"语言"配置项（Select：English / 简体中文），复用现有 `ConfigurationItem` 模式

### 阶段 2：文案抽取与替换（2~3 天，按影响面从大到小）

- [ ] `config/tools.ts`：为每个工具的标题/描述增加中文版本（结构改为 `{ en: {...}, zh: {...} }` 或按 key 引用消息文件），侧边栏/首页/搜索自动生效
- [ ] `utils/meta.ts`：标题拼接模板本地化
- [ ] 通用组件：`control-buttons/*`、`tool-card`、`page-section`、`configuration`
- [ ] 布局：`sidebar/*`、`search-bar`（占位符 + sr-only）、`theme-toggle`、`site-header`
- [ ] 11 个工具页面逐个替换硬编码文案（每页改动小，机械替换为主）
- [ ] `text/+inspector/lib.ts` 模式名：描述部分翻译，命名法保留英文

### 阶段 3：搜索与细节（1 天）

- [ ] `tools.ts` keywords 增加中文关键词（如 "json yaml 转换"），保证中文界面下 fuse.js 可搜
- [ ] 中文字体回退链：`font-family` 追加 `"PingFang SC", "Microsoft YaHei", sans-serif`
- [ ] 检查所有 `aria-label` / `sr-only` 已翻译
- [ ] 404 页、ErrorBoundary、搜索无结果页文案

### 阶段 4：验证与收尾（0.5 天）

- [ ] 为 `use-locale` 和 `t()` 补 Vitest 测试（参考 `tests/` 现有结构）
- [ ] 手动走查：中英切换后所有页面、深浅色、搜索、无障碍
- [ ] `pnpm check` + `pnpm test` + `pnpm build` 全绿
- [ ] 更新 README Todo（勾选 i18n）

**总估算：约 5~6 个工作日**（阶段 2 占大头，但多为机械替换）。

## 6. 二期展望（可选，SEO 方案 A）

- 路由改为 `/zh/*` 前缀结构，每种语言独立预渲染
- 需要评估 `react-router-auto-routes` 对多语言路由的支持方式，或改为 locale 段 + 消息文件按路由加载
- 增加 `hreflang` 标签与语言切换链接
- Firebase Hosting 无需改动（纯静态多目录）

## 7. 决策点（实施前需确认）

1. 方案 B 先行还是一次到位做方案 A？（建议 B 先行）
2. 默认语言策略：跟随浏览器语言，还是固定英文、用户手动切换？
3. 大小写模式名、"Json/Yaml" 等术语是否保留英文？（建议保留）
4. 是否接受中文字体回退系统字体（不引入中文 webfont）？（建议接受）