# DevToysWeb 项目指南（新人上手文档）

> 本文档面向刚接手本项目的新成员，介绍项目定位、目录结构、关键代码和开发注意事项。

## 1. 项目定位

DevToysWeb 是桌面工具集 [DevToys](https://github.com/veler/DevToys) 的 **Web 克隆版**，把常用的开发者小工具（JSON/YAML 转换、Base64 编解码、JWT 解码、哈希生成、文本对比等）搬到浏览器中，全部在**客户端本地完成**，无后端服务。

- 线上部署：Firebase Hosting（项目 ID `devtoysweb`）
- 许可证：MIT

## 2. 技术栈

| 类别 | 技术 | 说明 |
|---|---|---|
| 框架 | React 19 + React Router（`react-router` 8.x） | 使用**框架模式**（file-based routing） |
| 路由 | `react-router-auto-routes` | 自动根据 `app/routes/` 目录生成路由，`app/routes.ts` 只有一行 `autoRoutes()` |
| 构建 | Vite 8 + `@react-router/dev` | 见 `vite.config.ts` |
| 编译 | Babel + `babel-plugin-react-compiler` | **React Compiler 已启用**，组件无需手写 `useMemo`/`useCallback` |
| 样式 | Tailwind CSS 4（`@tailwindcss/vite`）+ `tw-animate-css` | 入口样式在 `app/app.css` |
| UI 组件 | `@base-ui/react`（无头组件）+ `class-variance-authority` + `clsx` | 封装在 `app/components/primitives/` |
| 编辑器 | `@monaco-editor/react` | 所有文本类工具的输入/输出编辑器 |
| 错误处理 | `neverthrow` | 用 `Result` 类型处理解析失败，见"关键模式" |
| 主题 | `next-themes` | 深色/浅色模式，`attribute="class"` |
| 搜索 | `fuse.js` | 侧边栏工具模糊搜索 |
| 测试 | Vitest + Testing Library + jsdom | 配置在 `vitest.config.ts`，用例在 `tests/` |
| 代码规范 | Biome（`biome.json`）+ `.editorconfig` | 代替 ESLint/Prettier |
| 类型 | TypeScript 7 | `pnpm check` 会先跑 `react-router typegen` 再 `tsc` |
| 运行时要求 | **Node ^24、pnpm ^12** | `package.json` 的 `devEngines` 强制校验，版本不符直接报错 |

## 3. 目录结构

```
DevToysWeb/
├── app/                        # 应用源码（全部客户端渲染，ssr: false）
│   ├── root.tsx                # 根组件：HTML 骨架、字体/图标预加载、主题 Provider、全局布局（Header + Sidebar + Main）
│   ├── routes.ts               # 路由入口，仅一行 autoRoutes()（自动路由）
│   ├── app.css                 # Tailwind 入口样式
│   ├── config/
│   │   ├── site.ts             # 站点名称、描述等全局配置
│   │   └── tools.ts            # ★ 工具注册表：所有工具分组/条目的唯一数据源
│   ├── components/
│   │   ├── primitives/         # 基础 UI 原语（button/input/select/switch/tooltip 等，基于 base-ui）
│   │   ├── control-buttons/    # 工具页通用操作按钮（复制/粘贴/打开文件/清空）
│   │   ├── editor.tsx          # Monaco 编辑器封装（自动跟随主题）
│   │   ├── diff-editor.tsx     # Diff 编辑器封装
│   │   ├── configuration.tsx   # 工具页"配置区"容器
│   │   ├── page-section.tsx / page-root-section.tsx  # 页面分区布局组件
│   │   ├── control-menu.tsx    # 编辑器右上角操作菜单
│   │   └── tool-card(s).tsx    # 首页工具卡片
│   ├── layout/
│   │   ├── sidebar.tsx         # 侧边栏（搜索框 + 全部工具 + 分组工具 + 设置）
│   │   ├── sidebar/            # 侧边栏子组件（tool-groups、search-bar、settings 等）
│   │   ├── site-header.tsx     # 顶栏
│   │   └── theme-toggle.tsx    # 深浅色切换
│   ├── hooks/use-theme.ts      # 主题 hook
│   ├── lib/
│   │   ├── json.ts             # safeJsonParse（neverthrow 封装）
│   │   └── style.ts            # cn()（类名合并工具）
│   ├── utils/meta.ts           # 路由 meta 生成（indexMeta / noindexMeta）
│   ├── routes/                 # ★ 页面路由（自动路由，文件名即 URL）
│   │   ├── index.tsx           # "/" 首页（所有工具卡片）
│   │   ├── $.tsx               # 404 兜底路由
│   │   ├── converters/         # 转换器组：json-yaml、number-base
│   │   ├── encoders-decoders/  # 编解码组：html、url、base64、jwt
│   │   ├── formatters/         # 格式化组：json
│   │   ├── generators/         # 生成器组：hash、uuid
│   │   ├── text/               # 文本组：inspector、diff
│   │   ├── search/             # 搜索结果页（fuse.js 模糊搜索）
│   │   └── settings/           # 设置页（目前只有深色模式）
│   ├── fonts/ & icons/         # 自托管字体与图标
├── tests/                      # Vitest 测试（镜像 app/ 结构）
├── .github/workflows/ci.yml    # CI：install → build → test
├── firebase.json               # Hosting 配置（cleanUrls、缓存策略）
├── react-router.config.ts      # ssr: false，预渲染所有静态路径
├── vite.config.ts              # Babel(React Compiler) + reactRouter + tailwindcss 插件
├── vitest.config.ts            # jsdom 环境、globals、setup 文件
└── biome.json                  # Lint/格式化规则
```

### 路由文件的命名约定（自动路由）

`app/routes/` 下的文件名直接映射 URL，且用 `+` 前缀区分"私有文件"：

- `converters/json-yaml.tsx` → 路由 `/converters/json-yaml`（页面组件）
- `converters/+json-yaml/` → **私有目录**，不会生成路由，存放该工具的实现代码（`lib.ts`、`use-page.ts`）
- `text/+diff/config.ts` → 同理，`+` 开头的文件/目录不生成路由
- 每个分组有 `index.tsx` 作为分组落地页（如 `/converters`）

## 4. 关键代码解析

### 4.1 工具注册表：`app/config/tools.ts`（最重要）

所有工具在 `toolGroups` 中集中注册，包含图标、短/长标题、描述、搜索关键词和路径。侧边栏、首页卡片、搜索、meta 信息全部由它驱动。

**新增一个工具时，第一步就是在这里注册**，否则侧边栏和首页不会出现入口。类型上 `path` 被约束为 `keyof Register["pages"]`（由 react-router typegen 生成），路径写错会直接编译报错——所以要先创建路由文件、跑过 typegen 后再注册。

### 4.2 工具页的三层结构模式

每个工具页遵循统一模式，以 JSON↔YAML 转换器为例：

1. **页面组件**（`routes/converters/json-yaml.tsx`）：纯 UI 组装。
   - 导出 `meta`（用 `utils/meta.ts` 的 `indexMeta` 生成 SEO meta）
   - 用 `PageRootSection` / `PageSection` / `Configuration` 搭布局
   - 每个输入区用 `ControlMenu` + `control-buttons`（粘贴/文件/复制/清空）+ `Editor`
2. **状态逻辑**（`+json-yaml/use-page.ts`）：`usePage()` hook 持有全部状态和联动逻辑（如"改 JSON → 自动转 YAML"）。
3. **纯函数**（`+json-yaml/lib.ts`）：与 React 无关的转换/格式化纯函数，**可单测**。

> 新写工具时请沿用这个 `页面组件 / use-page / lib` 三分结构，逻辑不要写进页面组件。

### 4.3 错误处理模式：neverthrow

解析用户输入一律不抛异常，而是返回 `Result`：

```ts
// app/lib/json.ts
export const safeJsonParse = fromThrowable(JSON.parse);

// lib.ts 中
return safeJsonParse(json).map(x => YAML.dump(x, { indent, quoteStyle: "double" }));
```

调用侧用 `.unwrapOr("")` 兜底——**解析失败时清空目标字段而不是弹错或崩溃**。新工具应保持一致。

### 4.4 编辑器封装：`app/components/editor.tsx`

对 `@monaco-editor/react` 的薄封装：根据 `use-theme` 的 `resolvedTheme` 自动切换 `light`/`vs-dark`，并预设 `automaticLayout: true`、关闭 minimap 等选项。注意 `options` 是**浅合并**，外部传入会覆盖默认项。

### 4.5 根布局：`app/root.tsx`

- `Layout` 定义整体网格：顶栏（3.5rem）+ 侧边栏（18rem）+ 主内容区
- `ThemeProvider`（next-themes）包裹全局，`defaultTheme="system"`
- 字体自托管并 `preload`（Inter + JetBrains Mono）
- `ErrorBoundary` 区分 404 / 普通错误，DEV 环境显示堆栈

### 4.6 搜索：`layout/sidebar/search-bar.tsx` + `routes/search/`

搜索框提交后跳转 `/search?q=...`；鼠标悬停/聚焦时用 `<PrefetchPageLinks>` 预取搜索页资源。搜索匹配依赖 `tools.ts` 里的 `keywords` 字段（fuse.js）。

### 4.7 构建与部署

- `pnpm build`：`react-router build` 后执行 `node scripts/rename-404.mjs`，把 `build/client/404/index.html` 改名为 `404.html`（Firebase Hosting 的 404 约定）。脚本用 Node `fs.renameSync` 实现，跨平台（原 Unix `mv` 写法在 Windows 上会失败）。
- `react-router.config.ts`：`ssr: false`（纯静态 SPA），`prerender` 预渲染所有静态路径 + `/404`。
- `firebase.json`：`cleanUrls: true`（URL 无 `.html` 后缀）、静态资源一年强缓存、HTML `must-revalidate`。
- CI（`.github/workflows/ci.yml`）：push/PR 到 `main` 时执行 `pnpm install --frozen-lockfile` → `build` → `test`。

## 5. 常用命令

```sh
pnpm install                   # 安装依赖（要求 pnpm 12 / Node 24）
pnpm exec react-router typegen # 生成路由类型（改路由后必须跑，否则 tsc 报错）
pnpm dev                       # 本地开发服务器
pnpm check                     # typegen + tsc + biome check（提交前必跑）
pnpm test                      # vitest（watch 模式关闭，跑一次即退出）
pnpm build                     # 生产构建（含 404.html 改名）
pnpm start                     # 本地 Firebase Hosting 模拟器预览构建产物
pnpm deploy                    # 部署到 Firebase（项目 devtoysweb）
```

## 6. 注意事项（踩坑清单）

1. **Node/pnpm 版本强制**：`devEngines` 配置为 `onFail: "error"`，Node 不是 24.x 或 pnpm 不是 12.x 会直接拒绝运行。
2. **改路由后必须 typegen**：路由类型由 `react-router typegen` 生成到 `+types`，新增/删除/改名路由文件后不跑 typegen，`tsc` 和编辑器都会报错。`pnpm check` 已包含此步。
3. **React Compiler 已启用**：`vite.config.ts` 通过 Babel 插件全局启用，**不要**再手动加 `useMemo`/`useCallback`/`React.memo`，也不要写会被编译器拒绝的模式（如渲染期间修改 props）。
4. **Monaco 编辑器已知问题**：编辑器可能不会随容器宽度收缩（[monaco-react#346](https://github.com/suren-atoyan/monaco-react/issues/346)），README 中已记录，遇到布局问题先查这里。
5. **`+` 前缀约定**：`routes/` 下 `+` 开头的文件/目录是私有的，不生成路由；把逻辑文件放进 `+xxx/` 目录是本项目惯例，不要放到路由可见位置。
6. **build 脚本里的 404 改名不能删**：`node scripts/rename-404.mjs` 是 Firebase Hosting 404 处理的必要步骤，且必须跨平台兼容（CI 在 ubuntu、开发者可能在 Windows）。
7. **错误处理统一用 neverthrow**：不要在 lib 层 `try/catch` 后抛异常或返回魔法值，保持 `Result` 风格。
8. **新工具四件套**：① `routes/<group>/<tool>.tsx` 页面 + `+<tool>/` 逻辑目录；② `config/tools.ts` 注册；③ 分组 `index.tsx` 无需改动（自动读取注册表）；④ 纯函数放 `lib.ts` 并补测试（参考 `tests/routes/generators/uuid.spec.tsx`）。
9. **代码风格**：用 Biome 而非 ESLint/Prettier；提交前跑 `pnpm check`。类名合并用 `lib/style.ts` 的 `cn()`。
10. **待办事项**（README）：Graphic 类工具未实现；设置页 i18n 未实现——接手后可关注这两块。

## 7. 测试

- 测试文件放在 `tests/`，镜像 `app/` 的目录结构，命名 `*.spec.tsx`
- 环境：jsdom + Testing Library，`globals: true`（无需 import describe/it/expect）
- setup 文件：`tests/setup.ts`
- 现有测试较少（侧边栏分组、搜索框、UUID 生成器），新工具的 `lib.ts` 纯函数是补测试的首选位置
