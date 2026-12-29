---
title: Git 零基础入门（3）：撤销后悔药、暂存与多人协作
description: 掌握最常用的撤销恢复命令、reset 与 revert 区别、stash 临时存档、远程同步以及 Merge vs Rebase 的黄金法则。
date: 2026-12-30T02:12:00
duration: 12min
tags: [Git]
---

[[TOC]]

> [!NOTE]
> 本篇是 Git 零基础入门系列第 3 篇。
> - 上一篇：[分支、合并与冲突解决](/notes/git-02-branch-and-merge)
> - 第 1 篇：[核心概念、配置与四大区域](/notes/git-01-basics)

## 场景一：还没 Commit，想撤销修改

> [!TIP]
> 现代 Git 推荐用 **`git restore`** 来撤销未提交的修改。

```bash
# 情况 A：工作区改乱了，还没 git add，想放弃修改回到上次提交
git restore app.ts

# 情况 B：不小心 git add 错了文件，想从暂存区撤回（不会删代码）
git restore --staged app.ts
```

> [!WARNING]
> `git restore <file>` 会直接丢弃工作区尚未提交的改动，执行前请先用 `git diff` 确认确实不需要这些内容。

## 场景二：已经 Commit 了，想“后悔”

这里有两种核心工具：**`git reset`**（回退历史）和 **`git revert`**（新增反向提交）。

点击下方按钮，对比它们对 `HEAD`、暂存区和工作区的不同影响：

<ClientOnly>
  <GitUndoDemo />
</ClientOnly>

| 命令 | 是否改写历史 | 适用场景 |
| --- | --- | --- |
| `git reset --soft <commit>` | 是 | 本地未推送，想撤回提交但保留已暂存改动 |
| `git reset --mixed <commit>`（默认） | 是 | 本地未推送，撤回提交并把改动退回工作区 |
| `git reset --hard <commit>` | 是 | 本地未推送，**彻底丢弃**该提交及工作区改动 |
| `git revert <commit>` | **否** | **已推送到远程的公共分支**，最安全的撤销方式 |

### 误操作救命稻草：`git reflog`

万一不小心用了 `git reset --hard` 以为代码丢了，别急——Git 会默默记录 `HEAD` 每次移动的历史（默认保留至少 30 天）：

```bash
# 查看所有 HEAD 移动记录，找到误删前的哈希值
git reflog

# 重新跳回那个提交
git reset --hard <找回的哈希值>
```

## 场景三：活干一半，突然要切分支修紧急 Bug

此时不想把半成品代码提交，可以用 **`git stash`** 把工作区临时“收进抽屉”：

```bash
# 临时保存当前未提交的改动，工作区变干净
git stash

# 切去别的分支修完 bug 回来后，恢复刚才存的改动并从栈中移除
git stash pop

# 查看存了哪些临时进度
git stash list
```

## 多人协作：与远程仓库同步

克隆一个项目后，Git 默认把远程仓库的地址起名为 **`origin`**。

```bash
# 查看绑定的远程仓库地址
git remote -v

# 首次把本地新分支推送到远程，并建立跟踪关系（之后只需 git push）
git push -u origin feature/login

# 只把远程最新记录拉到本地，不自动修改你当前的代码（更安全）
git fetch origin

# 等价于 git fetch + 自动合并到当前分支
git pull
```

> [!TIP]
> **日常协作好习惯**：每天开始写新代码前，先切回 `main` 执行一次 `git pull`，确保自己的功能分支是基于最新代码拉出来的。

## Merge vs Rebase：怎么选？

`git rebase` 的作用是把你分支上的提交“摘下来”，**按顺序重新放到目标分支的最新提交后面**，让历史变成一条干净的直线。

播放下方动画对比两者的差异：

<ClientOnly>
  <GitRebaseVsMergeDemo />
</ClientOnly>

```bash
# 在你自己的功能分支上，把 main 的最新改动同步过来
git switch feature
git rebase main
```

### 一条黄金法则

> [!IMPORTANT]
> **永远不要对已经推送到远程、且别人也在基于它工作的公共分支（如 `main`）执行 `git rebase`！**
> 因为 Rebase 会改写提交哈希，会导致队友的历史与你分叉冲突。它只适合用来**整理你自己还没合并的本地/个人分支**。

## 下一步：搭配 GitHub 实战

掌握了这 3 篇的核心概念与日常命令后，你已经能应付绝大多数本地开发和团队日常协作场景。

接下来最值得实践的是把 Git 和 **GitHub** 结合起来：
- 配置 SSH Key，免密码安全推送；
- 学会 **Fork → 新建分支 → Push → 发起 Pull Request（PR）** 的标准开源协作流程；
- 学习如何参与开源项目、响应 Code Review 修改意见并保持与上游仓库（`upstream`）同步。

（后续将单独补充一篇 **GitHub 与参与开源项目实战** 笔记。）

---

上一篇：[← 分支、合并与冲突解决](/notes/git-02-branch-and-merge) · 返回第 1 篇：[核心概念、配置与四大区域](/notes/git-01-basics)
