# pzj01.me

我的个人博客与学习笔记网站。

- Preview: [https://pzj01.netlify.app](https://pzj01.netlify.app)

## Tech Stack

- Vue 3 + TypeScript + Vite + `vite-ssg`
- UnoCSS + Shiki + Twoslash
- `unplugin-vue-router` + `unplugin-vue-markdown`
- Supabase（评论区）

## Sections

- `src/pages/blog/` — 博客文章
- `src/pages/notes/` — 学习笔记
- `src/pages/six/` — 个人随记
- `src/pages/photos.md` — 照片墙

## Commands

```bash
pnpm dev      # 本地开发 (http://localhost:3333)
pnpm build    # 构建静态站点并生成 RSS
pnpm preview  # 预览构建产物
pnpm lint     # ESLint 检查
```

> 给 AI 助手的项目说明与写作规范见 [AGENTS.md](./AGENTS.md)。
