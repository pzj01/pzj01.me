# AGENTS.md

本文件用于给 AI 编程助手提供项目背景、内容写作规范与工程约定。

## 项目概览

- 个人博客与学习笔记网站（`pzj01.me`），基于 **Vue 3 + TypeScript + Vite + `vite-ssg` + UnoCSS**，部署于 Netlify。
- 预览地址：https://pzj01.netlify.app
- 包管理器：**`pnpm`**（`pnpm@10.6.5`）。

## 常用命令

```bash
pnpm dev        # 本地开发服务器（端口 3333，--host）
pnpm build      # 静态站点构建并生成 RSS（vite-ssg build && pnpm rss）
pnpm preview    # 预览构建产物
pnpm lint       # ESLint 检查（@antfu/eslint-config）
pnpm lint:fix   # ESLint 自动修复
pnpm rss        # 单独重新生成 dist/feed.{xml,json,atom}
```

## 目录结构

```text
src/
  pages/
    blog/       # 博客文章（技术解析、Web API、设计模式、源码解读等）
    notes/      # 学习笔记（SVG、HTTP/TCP/CORS、工具配置、读书笔记等）
    six/        # 个人随记 / 日记（六年之约）
    tag/        # 标签页路由
    index.md    # 首页
    archive.md  # 归档页
    tags.md     # 标签索引
    photos.md   # 照片墙
    use.md      # 常用工具
  components/
    WrapperPost.vue   # Markdown 页面统一包裹组件（标题、日期、音乐、评论区、返回）
    Posts.vue         # 按目录自动读取路由与 frontmatter 渲染列表
    demo/             # 可交互 Demo 组件（WebGL、CSS Houdini、SVG、Web API）
    highlight/        # Markdown 内联高亮组件（自动导入）
    comment/          # Supabase 评论区组件
  composables/        # 自动导入的组合式函数（audio、comment、dark、toast）
  utils/              # 自动导入的工具函数（supabase、toast、webgl 等）
  styles/             # main.css、prose.css、rich.css、shiki.css
scripts/rss.ts        # 构建后生成 feed.xml / feed.json / feed.atom
transformer.ts        # 自定义 Shiki transformer（复制按钮、语言标识、CSS 变量替换）
public/images/        # 文章与页面静态图片资源（通过 /images/... 引用）
.examples/            # 独立配套示例代码（不参与主站构建）
todo.md               # 待学习 / 待写主题清单
```

## 文章与笔记写作规范

新增文章或笔记时，直接在对应目录新建 `.md` 文件即可。`unplugin-vue-router` 会自动生成路由，`Posts.vue` 和 `scripts/rss.ts` 会自动收录，**无需手动修改索引页**。

### 放置目录

- **`src/pages/blog/<slug>.md`**：完整博客文章（kebab-case 英文文件名）。
- **`src/pages/notes/<slug>.md`**：知识点整理、速查与学习笔记（kebab-case 英文文件名）。
- **`src/pages/six/YYYY-MM-DD.md`**：个人随记（仅在用户明确要求时新增）。

### Frontmatter 模板

所有文章 / 笔记需包含以下字段（`src/types.ts` 中定义，`WrapperPost.vue` 通过 `date` 判断是否为文章页并展示日期、返回按钮和评论区）：

```yaml
---
title: 文章标题
description: 一句话简介
date: 2026-12-28
duration: 10min
tags: [JavaScript, Web API]
---
```

- `title`：简洁清晰的中文标题。
- `description`：简短描述，会显示在标题下方和 RSS 中。
- `date`：推荐 `YYYY-MM-DD` 或 `YYYY-MM-DDTHH:mm:ss` 格式（若需精确排序可带时间）。
- `duration`：预计阅读时长，推荐统一使用 `Xmin`（如 `5min`、`15min`）。
- `tags`：YAML 数组，尽量复用已有标签命名（如 `Vue3`、`CSS`、`SVG`、`Web API`、`Design Pattern`、`HTTP`、`六年之约` 等）。
- `music`（可选）：`/audio/` 下的音频文件名。

### Markdown 增强语法与组件

- **目录**：长文章在正文开头加 `[[TOC]]`（自动收录 `h2`、`h3`）。
- **提示框（GitHub Alerts）**：支持 `NOTE`、`TIP`、`IMPORTANT`、`WARNING`、`CAUTION`、`PREFACE`。
- **代码块**：Shiki 双主题高亮（`vitesse-light` / `vitesse-dark`）+ Twoslash（显式触发）+ 自动附带语言标识与复制按钮。
- **内联高亮组件**（已自动导入，无需 `import`）：
  - `<Command>`、`<Function>`、`<Path>`、`<Major>`、`<Minor>`、`<Patch>`
- **魔法链接**：支持 `{@github-username}`，以及预设关键词链接（`Arc`、`Chrome`、`VS Code`、`Vitesse Theme`、`Postman`、`Youtube`）。
- **站内链接**：使用无后缀路由路径，例如 `[Proxy](/blog/js-proxy)`。
- **图片**：存放在 `public/images/`，以 `![alt](/images/xxx.png)` 引用；全局点击图片会自动打开灯箱预览。
- **风格**：中文为主，代码与专有名词保留英文；结构清晰、善用表格和示例，避免空泛总结。

## 代码开发约定

- **路由与自动导入**：组件（`src/components/**`）、`src/composables/`、`src/utils/`、`vue`、`@vueuse/core`、`vue-router` 均已通过 `unplugin-vue-components` / `unplugin-auto-import` 自动导入。
- **SSR 兼容**：项目使用 `vite-ssg` 预渲染。访问 `window`、`document`、WebGL、Canvas 等浏览器 API 的逻辑，必须放在 `onMounted` 中或使用 `<ClientOnly>` 包裹，避免构建时报错。
- **样式**：优先使用 UnoCSS 原子类；文章排版样式在 `src/styles/prose.css` 中维护。
- **代码风格**：遵循 `@antfu/eslint-config`（无分号、单引号、2 空格缩进）。改动代码后可运行 `pnpm lint` 或 `pnpm build` 验证。
- **边界**：`.examples/` 目录仅用于存放配套示例，除非用户要求，否则不要修改。
