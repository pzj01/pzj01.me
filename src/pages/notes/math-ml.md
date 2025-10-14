---
title: MathML
description: MathML 语法
duration: 5min
date: 2025-09-28
tags: [HTML, MathML]
---

<abbr title="Mathematical Markup Language，数学标记语言">MathML</abbr>是一种基于 XML 的标记语言，专门用于在网页和其他数字文档中表示数学公式和表达式。它是<abbr title="World Wide Web Consortium">W3C</abbr>制定的标准，旨在以结构化、语义化的方式描述数学内容，使其既能被浏览器渲染为可视化公式，又能被机器（如数学软件、屏幕阅读器）解析和处理。

## math

`<math>` 标签是<Major>MathML</Major>中的顶层元素，用于表示数学公式或表达式，可以嵌套在其他 HTML 元素中，通常用于在网页中显示数学内容。

## 基础元素

- `<mi>` 标签用于表示数学符号，通常用于表示变量、常量、函数等。
- `<mn>` 标签用于表示数值，通常用于表示整数、分数等。
- `<mo>` 标签用于表示数学运算符号，通常用于表示加法、减法、乘法等。
- `<mrow>` 标签用于表示数学表达式中的一行，通常用于组合多个基础元素。

## 分数表示

`<mfrac>` 标签用于表示分数，通常用于表示分数的分子和分母，使用<Minor>linethickness</Minor>属性来控制分数线的粗细。

<math block>
  <mfrac w-8 mx-auto linethickness="1px">
    <mrow>
      <mn mb-2 text-2xl>1</mn>
    </mrow>
    <mrow>
      <mn mt-2 text-2xl>2</mn>
    </mrow>
  </mfrac>
</math>

```html
<math>
  <mfrac linethickness="1px">
    <!-- 分子 -->
    <mrow>
      <mn>1</mn>
    </mrow>
    <!-- 分母 -->
    <mrow>
      <mn>2</mn>
    </mrow>
  </mfrac>
</math>
```

## 指数表示

`<msup>` 标签用于表示指数，通常用于表示指数的底数和指数，使用 `linethickness` 属性来控制指数线的粗细。

<math block>
  <msup>
    <mn text-2xl>x</mn>
    <mi text-lg>2</mi>
  </msup>
</math>

```html
<math>
  <msup>
    <!-- 底数 -->
    <mn>x</mn>
    <!-- 指数 -->
    <mi>2</mi>
  </msup>
</math>
```

## 下标表示

`<msub>` 标签用于表示下标，通常用于表示下标的基数和下标。

<math>
  <msub>
    <mn text-2xl>x</mn>
    <mn text-lg>1</mn>
  </msub>
</math>

```html
<math>
  <msub>
    <mn text-2xl>x</mn>
    <mn text-2xl>1</mn>
  </msub>
</math>
```

> 可以使用 `<msubsup>` 同时表示下标和指数。

## 平方根表示

`<msqrt>` 标签用于表示平方根。

<math>
  <msqrt>
    <mrow>
      <mn>4</mn>
    </mrow>
  </msqrt>
</math>

```html
<math>
  <msqrt>
    <mrow>
      <mn>4</mn>
    </mrow>
  </msqrt>
</math>
```

### 根指数表示

`<mroot>` 标签用于表示根指数，通常用于表示根的底数和指数。

<math>
  <mroot>
    <mn text-2xl>3</mn>
    <mn text-lg>2</mn>
  </mroot>
</math>

```html
<math>
  <mroot>
    <mn text-2xl>3</mn>
    <mn text-lg>2</mn>
  </mroot>
</math>
```

## 矩阵表示

`<mtable>` 标签用于表示矩阵，`<mtr>` 标签用于表示矩阵的行，`<mtd>` 标签用于表示矩阵的元素。

<math mx-auto>
  <mtable>
    <mtr>
      <mtd><mn>1</mn></mtd>
      <mtd><mn>2</mn></mtd>
    </mtr>
    <mtr>
      <mtd><mn>2</mn></mtd>
      <mtd><mn>3</mn></mtd>
    </mtr>
  </mtable>
</math>

```html
<math>
  <mtable>
    <mtr>
      <mtd><mn>1</mn></mtd>
      <mtd><mn>2</mn></mtd>
    </mtr>
    <mtr>
      <mtd><mn>2</mn></mtd>
      <mtd><mn>3</mn></mtd>
    </mtr>
  </mtable>
</math>
```
