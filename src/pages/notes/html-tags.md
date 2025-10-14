---
title: 一些不常见的 HTML 标签
description: 你不一定会用但是一定要知道的 HTML 标签
duration: 5min
date: 2025-09-06
tags: [html]
---

[[TOC]]

虽然这些标签在[MDN](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Element)上都有详细的介绍，但是我还是选择自己加深一下印象。

## abbr

`<abbr>` 表示用于一个缩写词或首字母缩略词。可以搭配 `title` 属性来显示完整的名称。

以下为例子，请看下面的例子：

<abbr title="Model Context Protocol">MCP</abbr>是一个开放标准协议，旨在标准化人工智能应用（特别是大型语言模型，LLMs）与外部数据源、工具或服务的交互方式。它由 Anthropic 于2024年11月25日首次发布，被设计为 AI 系统的“通用适配器”，类似于 USB-C 为硬件设备提供的标准化连接方式。MCP 允许 AI 代理动态、安全地访问外部资源，从而增强其上下文感知能力和实际操作能力。

## address

`<address>` 标签用于表示文档的作者，地址，或者其他联系信息。

以下为例子：
<address>江西省大昌市第七中学</address>

## bdi

`<bdi>` 标签用于分隔一段文本使其不受浏览器的双向隔离算法（Bidirectional Algorithm，BIDI）的影响，通常用于在多语言环境下，使文本在不同语言环境中的显示效果一致。

以下为例子，请看下面的例子：
- 中文：<bdi>你好，世界！</bdi>
- 英语：<bdi>Hello, world!</bdi>
- 日语：<bdi>こんにちは、世界！</bdi>
- 韩语：<bdi>안녕하싀사람!</bdi>
- 泰语：<bdi>สวัสดีชาวโลก!</bdi>
- 阿拉伯语：哈哈哈，<bdi>مرحبا، العالم!</bdi>
- 印度语：<bdi>नमस्ते, दुनिया!</bdi>
- 法语：<bdi>Bonjour, monde!</bdi>
- 俄语：<bdi>Здравствуйте, мир!</bdi>

## bdo

`<bdo>` 标签用于直接指定文本的方向，使用 `dir` 属性，可以是`ltr`（从左到右）或者`rtl`（从右到左）。

以下为例子，请看下面的例子：

<bdo dir="rtl">你好，世界！</bdo>

## cite

`<cite>` 标签用于表示引用的文献，或者任何引用的内容的来源或者出处。

以下为例子：
<blockquote>
  乘风破浪会有时,直挂云帆济沧海。出自李白的<cite>《行路难》</cite>
</blockquote>

## dl、dt、dd

`<dl>` 标签表示一些文章或者论文中的特别词语的描述列表，`<dt>` 标签表示描述的词语，`<dd>` 标签表示词语的详细描述。

以下为例子，请看下面的例子：
<dl>
  <dt>HTML</dt>
  <dd>超文本标记语言</dd>
  <dt>CSS</dt>
  <dd>层叠样式表</dd>
  <dt>JavaScript</dt>
  <dd>脚本语言</dd>
</dl>

## data

`<data>` 用于表示一些需要被人和机器读取的数据，使用 `value` 属性表示机器可读的数据。

以下为例子：
- <data value="1">Macbook Pro 2025</data>
- <data value="2">iPhone Pro 17</data>
- <data value="3">AirPod Pro 2</data>

## dfn

`<dfn>` 标签用于标记一个术语的定义或首次介绍的实例，表示该术语在此处被定义或解释，通常和 `title` 属性一起使用。

以下是例子：

<dfn>
  <abbr title="Application Programming Interface">API</abbr>
</dfn>是应用程序接口的缩写，通常用于表示一个应用程序的公共接口，允许其他应用程序和服务访问和操作该应用程序的功能。

## embed

用于将外部内容（如音频、视频、Flash 文件或其他插件内容）嵌入到网页中。它是一个简单的、自闭合标签，通常用于嵌入单一类型的资源。

```html
<embed src="document.pdf" type="application/pdf" width="600" height="400">
```

## figure、figcaption

`<figure>` 标签用于表示组织和描述与文档内容相关的独立内容单元，例如图像、图表、代码片段或其他多媒体内容，`<figcaption>` 标签用于为`<figure>` 标签中的内容添加标题或者其他描述。

<figure>
  <img src="https://antfu.me/assets/p-2025-04-06-07-19-55-000-1-CbTBdurd.jpg" alt="樱花" />
  <figcaption>东京的樱花，出自 antfu 的帖子
    <cite>
      <a href="https://antfu.me/posts/ohayo-tokyo#%E5%BC%95%E3%81%A3%E8%B6%8A%E3%81%97">おはよう、東京！</a>
    </cite>
  </figcaption>
</figure>

## iframe

用于嵌入一个外部 HTML 文档，通常用于在网页中嵌入其他网页。

<iframe referrerPolicy="no-referrer" width="560" height="315" src="https://antfu.me"></iframe>

## kbd

`<kbd>` 表示一个键盘中的实际按键，通常用于表示快捷键。

以下为例子：

<kbd>Ctrl</kbd> + <kbd>C</kbd>

## mark

`<mark>` 标签用于标记文档中的重要内容，通常用于标记搜索结果等。

以下为例子：

我爱玩<mark>galgame</mark>，你也爱玩吗？

## object

用于嵌入多种类型的外部资源，包括多媒体（音频、视频）、插件内容（Flash、PDF）、甚至其他 HTML 文档（如 iframe 效果）。它比 `<embed>` 更通用，支持嵌套 `<param>` 标签以传递参数。

```html
<object data="document.pdf" type="application/pdf" width="600" height="400">
  <param name="view" value="FitH">
  <p>您的浏览器不支持 PDF，请 <a href="document.pdf">下载文件</a> 查看。</p>
</object>
```

## pre

`<pre>` 标签用于保留原始（包括空格，换行符，制表符）的格式，在预格式化的文本上使用，通常和 `code` 标签一起表示计算机代码。

以下为例子，请看下面的例子：

<pre>
 ppppppppp    zzzzzzzzz              jj
pp      pp          zz               jj
pppppppppp         zz                jj
pp                zz                 jj
pp               zz                  jj
pp              zz                   jj
pp             zz         jj         jj
pp            zz           jj       jj
pp           zzzzzzzzzz     jjjjjjjjj.
</pre>

## picture

用于可以为不同的设备实现不同的图片，使用 `<source>` 定义多个图片的多种格式。

```html
<picture>
  <source media="(min-width: 600px)" srcset="1.jpg" />
  <source media="(min-width: 400px)" srcset="2.jpg" />
  <img src="default.jpg" />
</picture>
```

## q

`<q>` 标签用于表示短一些引用的文本，比如引号中的一段话，`cite` 属性用于表示引用的来源，比较长的引用请使用 `<blockquote>`。

以下为例子：

<q cite="无名氏">一切都是为了更好的明天。</q>

## ruby、rp、rt

`<ruby>` 标签用于为一些需要文字提供发音注释，通常用于中文、日语等语言，`rp` 负责在不支持 ruby 标签的浏览器中使用回退显示方式，`rt` 负责显示注释。

以下为例子：

<ruby>中文<rp>(</rp><rt>Zhong Wen</rt><rp>)</rp></ruby>

## samp

`<samp>` 标签全称 Sample Output（样本输出），通常用于表示计算机代码的输出，默认会使用 `monospace` 样式。

以下为例子：

<samp>echo "Hello, world!"</samp>

## time

`<time>` 标签用于表示一个日期，使用 `datetime` 属性表示日期的时间，通常用于表示文章中的日期。

以下为例子：

今天是 <Today />

## track

<video width="320" mx-auto controls>
  <source type="video/mp4" src="/videos/IMG_1524.mp4" />
  <track default kind="captions" src="/tracks/test.vtt" srclang="zh-CN" />
  您的浏览器不支持 HTML5 视频播放
</video>

<details>
  <summary>代码</summary>

```html
<video width="320" mx-auto controls>
  <source type="video/mp4" src="/videos/IMG_1524.mp4" />
  <track default kind="captions" src="/tracks/test.vtt" srclang="zh-CN" />
  您的浏览器不支持 HTML5 视频播放
</video>
```

</details>

## var

`<var>` 标签用于表示变量，通常用于表示计算机代码中的变量名称或者数学表达式中的变量。

以下为例子：

<var>x</var> = <var>a</var> + <var>b</var>

## 图像映射（map、area）

> [!TIP]
> `<area>` 标签必须在 `<map>` 标签中才能使用。

图像映射是一块区域链接的图像，`<map>` 用于创建图像映射的容器，`<area>` 用于定义图像映射的具体区域。

使用 `name` 属性来定义映射的名称，使用 `usemap` 属性来引用映射的名称。

以下是例子：

<map name="map">
  <area shape="rect" coords="0,0,350,425" alt="Computer" href="/notes/html-tags#var">
  <area shape="rect" coords="350,0,700,425" alt="Phone" href="/notes/html-tags#文本样式相关标签">
</map>
<img src="/images/缠流子.jpeg" alt="斩服少女缠流子" usemap="#map">

<details>
  <summary>代码</summary>

```html
<map name="map">
  <area shape="rect" coords="0,0,350,425" alt="Computer" href="/notes/html-tags#var">
  <area shape="rect" coords="350,0,700,425" alt="Phone" href="/notes/html-tags#文本样式相关标签">
</map>
<img src="/images/缠流子.jpeg" alt="斩服少女缠流子" usemap="#map">
```

</details>

## 文本样式相关标签

- `<b>` 表示<b>加粗的文本</b>。
- `<i>` 表示<i>斜体的文本</i>。
- `<em>` 表示<em>强调的文本</em>，它和 `<i>` 有相同的效果，但是有不同的语义，[MDN中的解释](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/em#i_vs._em)。
- `<s>` 表示<s>删除线的文本</s>，如果表示一段删除的内容请使用 `<del>`，如果表示一段插入的内容请使用 `<ins>`。
- `<u>` 表示<u>下划线的文本</u>。
- `<sub>` 表示<sub>下标的文本</sub>。
- `<sup>` 表示<sup>上标的文本</sup>。
- `<small>` 表示<small>小的文本</small>。
- `<strong>` 表示<strong>重要的文本</strong>，它和 `<b>` 有相同的效果，但是有不同的语义，[MDN中的解释](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/strong#bold_vs._strong)。
- `<del>` 表示被<del>删除的一段文本</del>，通常用来表示删除的内容。
- `<ins>` 表示<ins>插入的一段文本</ins>，通常用来表示新增的内容。

## 完整的表格

- `<caption>` 为表格的标题，

<table>
  <caption>
    课程表
  </caption>
  <colgroup>
    <col>
    <col span="2" bg-sky>
    <col span="3" bg-green>
    <col span="1" bg-yellow>
  </colgroup>
  <thead>
    <tr>
      <th></th>
      <th>星期一</th>
      <th>星期二</th>
      <th>星期三</th>
      <th>星期四</th>
      <th>星期五</th>
    </tr>
    </thead>
    <tbody>
      <tr>
        <th>第一节</th>
        <td rowspan="2">计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
      </tr>
      <tr>
        <th>第二节</th>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
      </tr>
      <tr>
        <th>第三节</th>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
      </tr>
      <tr>
        <th>第四节</th>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
        <td>计算机原理</td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <th>备注：</th>
        <th colspan="5">周末休息</th>
      </tr>
    </tfoot>
</table>

## 其他标签

- [MathML标签](http://localhost:3333/notes/math-ml)
- [SVG标签](http://localhost:3333/tag/SVG)
