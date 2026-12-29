---
title: Git 零基础入门（2）：分支、合并与冲突解决
description: 理解分支的指针本质与 HEAD 概念，掌握现代分支管理命令、两种合并方式与冲突解决流程。
date: 2026-12-30T02:11:00
duration: 12min
tags: [Git]
---

[[TOC]]

> [!NOTE]
> 本篇是 Git 零基础入门系列第 2 篇。
> - 上一篇：[核心概念、配置与四大区域](/notes/git-01-basics)
> - 下一篇：[撤销后悔药、暂存与多人协作](/notes/git-03-undo-and-collab)

## 分支（Branch）的本质是什么？

很多人以为“新建一个分支 = 把整个项目文件夹复制一份”。**其实不是！**

在 Git 里，一个分支本质上只是**一个指向某次 Commit 的轻量指针**（文件里只存了 40 位的提交哈希）。所以创建和切换分支几乎是瞬间完成的。

那 **`HEAD`** 是什么？它是一个特殊指针，永远指向**你当前正在工作的那个分支**。

### 为什么现代开发离不开分支？

- **`main` 分支**永远保持稳定、可上线；
- 开发新功能或修 bug 时，拉出一条独立分支（如 `feature/login`、`fix/navbar`）；
- 做完了确认没问题，再合并回 `main`，然后把临时分支删掉。

这样即使你的新功能写一半崩了，也完全不会影响 `main` 分支上的队友。

## 交互演示：分支、合并与冲突

动手点一点，观察 `main`、`feature` 和 `HEAD` 指针是如何移动的；也可以切换到第二个标签页演练冲突解决：

<ClientOnly>
  <GitBranchMergeDemo />
</ClientOnly>

## 现代分支必备命令

> [!TIP]
> 现代 Git（2.23+）推荐用职责更清晰的 **`git switch`** 来切换/创建分支，而不是什么都能干的旧命令 `git checkout`。

```bash
# 查看本地分支（带 * 号的是当前所在分支）
git branch

# 创建并立即切换到新分支（推荐）
git switch -c feature/login
# 等价旧写法：git checkout -b feature/login

# 切换回已有分支
git switch main
# 等价旧写法：git checkout main

# 合并完成后，删除已合并的功能分支
git branch -d feature/login

# 强制删除（未合并但确认不要了）
git branch -D feature/login
```

## 合并分支（Merge）的两种常见情况

把 `feature` 分支的改动合进 `main`，**第一步永远是先切回目标分支 `main`**：

```bash
git switch main
git merge feature
```

根据两边的提交历史不同，Git 会呈现两种结果：

### 1. Fast-Forward（快进合并）

当你切出 `feature` 后，`main` **没有产生任何新提交**。Git 只需要把 `main` 指针直接往前挪到 `feature` 的最新提交即可，历史保持一条干净的直线。

### 2. Merge Commit（三方合并 / `--no-ff`）

当 `main` 和 `feature` **各自都有了新提交**（历史分叉了），Git 会创建一个新的合并提交（Merge Commit），同时指向两个父提交。

如果你希望即使能快进也**刻意保留分支开发轨迹**（很多团队习惯这样），加上 `--no-ff`：

```bash
git merge --no-ff feature
```

| 命令 | 结果 | 适用场景 |
| --- | --- | --- |
| `git merge feature` | 能快进就快进，分叉才建合并提交 | 个人项目 / 简单协作 |
| `git merge --no-ff feature` | 始终生成一个合并提交 | 团队需要保留完整功能分支历史 |

## 遇到合并冲突（Conflict）怎么办？

不要慌！冲突不是报错崩了，只是 Git 发现**两条分支同时改了同一个文件的同一行**，它不敢替你做决定，于是停下来请你裁决。

### 冲突标记怎么看？

打开冲突文件，你会看到类似这样的标记：

```ts
<<<<<<< HEAD
const title = '我的博客'
=======
const title = '技术与生活'
>>>>>>> feature
```

- `<<<<<<< HEAD` 到 `=======`：**当前分支**（你正在 `main` 上）的代码；
- `=======` 到 `>>>>>>> feature`：**被合并进来**的分支的代码。

### 解决冲突标准 3 步

1. **编辑文件**：和相关队友确认要保留哪一版（或手动融合成正确代码），并**删掉 `<<<<<<<`、`=======`、`>>>>>>>` 这三行标记**。
2. **标记已解决**：执行 `git add <冲突文件>`。
3. **完成合并**：执行 `git commit`（Git 会自动填好默认合并信息）。

> [!NOTE]
> 如果改一半发现合并错了想反悔，随时执行 `git merge --abort`，项目会立刻恢复到合并前的状态。

---

上一篇：[← 核心概念、配置与四大区域](/notes/git-01-basics) · 下一篇：[撤销后悔药、暂存与多人协作 →](/notes/git-03-undo-and-collab)
