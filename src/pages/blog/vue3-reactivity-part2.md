---
title: Vue3 reactivity 源码解读 —— 第二部分
description: 了解 Vue3 的响应式系统
duration: 25min
date: 2025-06-11
tags: [Vue3]
---

[[TOC]]

在[上一篇](/blog/vue3-reactivity-part1)帖子中我们是通过 <Function>createReactiveObject()</Function> 创建的响应式对象，那么在这一篇中我们来看看如何拦截和处理对响应式对象的各种操作，包括属性访问、设置、删除等。

首先我们需要一个 proxyHandler 来拦截这些操作，我们先尝试创建一个对象，只处理属性访问。

```ts
const reactiveHandler = {
  get(target, key, receiver) {
    // 处理内部标识符
    if (key === ReactiveFlags.SKIP)
      return target[ReactiveFlags.SKIP]

    if (key === ReactiveFlags.IS_REACTIVE) {
      return true
    }

    if (key === ReactiveFlags.IS_READONLY) {
      return false
    }

    if (key === ReactiveFlags.IS_SHALLOW) {
      return false
    }

    if (key === ReactiveFlags.RAW) {
      return target
    }

    // 依赖收集...
    return Reflect.get(target, key, receiver)
  },
  set(target, key, value) {
    const oldValue = target[key]

    // 如果值没有发生变化就返回
    if (!hasChanged(value, oldValue))
      return

    const result = Reflect.set(target, key, value)

    // 依赖触发...
    return result
  }
}
```

但是我们的的响应式数据有多个版本，所以需要多个 proxyHandler 处理，所以我们可以实现一个类来创建不同的版本。
