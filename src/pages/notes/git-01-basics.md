---
title: Git 零基础入门（1）：核心概念、配置与四大区域
description: 从零理解 Git 的仓库、快照提交、配置与四大区域，掌握现代开发最基础的日常命令。
date: 2026-12-30T02:10:00
duration: 10min
tags: [Git]
---

[[TOC]]

> [!NOTE]
> 本系列共 3 篇，只聚焦现代开发与多人协作**真正用得到**的核心概念和命令：
> 1. **核心概念、配置与四大区域**（本篇）
> 2. [分支、合并与冲突解决](/notes/git-02-branch-and-merge)
> 3. [撤销后悔药、暂存与多人协作](/notes/git-03-undo-and-collab)

## 为什么需要 Git？

写文档或代码时，你一定经历过这种崩溃瞬间：

```text
项目_最终版.zip
项目_最终版_改好了.zip
项目_最终版_真的最终版.zip
```

**Git** 是一个分布式的**版本控制系统**。你可以把它理解成给项目装了一个“时光机”：

- 随时拍下项目当前状态的**快照（Commit）**，写上做了什么修改；
- 出错了能一键回到过去的任意时间点；
- 多个人同时改同一个项目时，不用互相发压缩包，也能有序合并各自的代码。

## 两个最重要的底层概念

### 1. 仓库（Repository）

仓库就是一个**被 Git 接管的普通文件夹**。当你执行 `git init` 后，目录里会多出一个隐藏的 `.git/` 文件夹——所有的历史记录、分支指针和配置都藏在里面。

- **本地仓库**：在你自己电脑上的仓库；
- **远程仓库**：托管在 GitHub、GitLab、Gitee 等服务器上的仓库，用于备份与多人协作。

### 2. 提交（Commit）= 快照（Snapshot）

每次 `git commit` 都会生成一个**唯一的哈希 ID**（例如 `a3f9c1d`）、作者信息、时间和提交说明。

> [!TIP]
> 你可以把每个 Commit 想象成一张「游戏存档」。它记录的是提交那一刻整个项目的状态快照，而不是零散的“第 3 行删了两个字”。

## 安装与首次配置

从 [git-scm.com](https://git-scm.com/) 下载安装后，打开终端执行一次全局配置（`--global` 表示对这台电脑上的所有仓库生效）：

```bash
# 设置你的身份信息（会出现在每次提交记录里）
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

# 推荐：默认主分支统一命名为 main（与现代 GitHub 保持一致）
git config --global init.defaultBranch main

# 查看当前生效的配置
git config --list
```

如果某个公司/开源项目需要单独的邮箱，去掉 `--global`，在该项目文件夹内重新执行即可（**本地配置优先级高于全局配置**）。

## 核心中的核心：四大区域

这是零基础学 Git 最容易晕的地方，也是最关键的心智模型：

| 区域 | 英文 | 一句话理解 |
| --- | --- | --- |
| **工作区** | Working Tree | 你在编辑器里直接看到、修改的文件 |
| **暂存区** | Staging Area | “下次提交的草稿箱 / 购物车” |
| **本地仓库** | Local Repo | 已经正式存档的历史版本（`.git/`） |
| **远程仓库** | Remote Repo | 云端的共享仓库，用于备份和协作 |

### 为什么多出一个「暂存区」？

假设你同时改了 `login.ts`（修好了登录 bug）和 `theme.css`（换了半截样式）。有了暂存区，你可以**只把 `login.ts` 放进暂存区并提交**，让这次提交只专注“修复登录 bug”，而半成品 `theme.css` 继续留在工作区慢慢写。

点击下方按钮，直观感受一个文件如何在四个区域之间流转：

<ClientOnly>
  <GitWorkflowDemo />
</ClientOnly>

## 每天都会用到的基础命令

### 1. 创建或获取仓库

```bash
# 在当前文件夹初始化一个新的本地仓库
git init

# 或者从远程地址克隆一个已有仓库到本地
git clone <仓库地址>
```

### 2. 日常“三连击”：查看 → 暂存 → 提交

```bash
# 随时查看哪些文件被修改、是否已暂存（最常用的命令！）
git status

# 查看具体改了哪些代码
git diff            # 工作区 vs 暂存区
git diff --staged   # 暂存区 vs 上次提交

# 将指定文件加入暂存区
git add app.ts
# 或加入当前所有改动
git add .

# 把暂存区的内容正式提交到本地仓库
git commit -m "feat: 添加首页导航栏"
```

> [!TIP]
> 提交信息推荐用简短的前缀说明目的，例如 `feat:`（新功能）、`fix:`（修 bug）、`docs:`（改文档）、`refactor:`（重构）。

### 3. 查看历史记录

```bash
# 简洁单行查看提交历史
git log --oneline

# 带分支线条的全局历史视图（协作时非常直观）
git log --oneline --graph --all
```

## 用 `.gitignore` 忽略不需要的文件

依赖包（`node_modules/`）、构建产物（`dist/`）、系统隐藏文件（`.DS_Store`）和含密钥的 `.env` **绝对不要提交到仓库**。

在项目根目录创建 `.gitignore` 文件：

```text
# 依赖与构建产物
node_modules/
dist/

# 环境变量与密钥
.env
.env.local

# 系统与编辑器文件
.DS_Store
.vscode/
```

---

下一篇：[Git 零基础入门（2）：分支、合并与冲突解决 →](/notes/git-02-branch-and-merge)
