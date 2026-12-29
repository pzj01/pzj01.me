<script setup lang="ts">
const canvasRef = useTemplateRef('canvasRef')

interface CellNode {
  x: number
  y: number
  vx: number
  vy: number
  baseRadius: number
  depth: number // 0.4 ~ 1.0，用于景深层次
  phase: number
  breatheSpeed: number
  excite: number // 神经冲动抵达时的短暂高亮 [0, 1]
  membraneSeed: number
  hueShift: number
}

interface SignalPulse {
  from: number
  to: number
  progress: number
  speed: number
  curveOffset: number
  hueShift: number
}

interface Ripple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
}

const MAX_CONNECTION_DIST = 165
const MOUSE_RADIUS = 190
const MAX_PULSES = 28

let rafId = 0
let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0
let dpr = 1
let cells: CellNode[] = []
let pulses: SignalPulse[] = []
let ripples: Ripple[] = []
let lastTime = 0
let nextPulseTime = 0
let enablePointer = false

const pointer = {
  x: -9999,
  y: -9999,
  active: false,
}

function getTargetCellCount() {
  const area = window.innerWidth * window.innerHeight
  return Math.max(36, Math.min(82, Math.round(area / 21000)))
}

function createCell(): CellNode {
  const depth = 0.4 + Math.random() * 0.6
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.28 * depth,
    vy: (Math.random() - 0.5) * 0.28 * depth,
    baseRadius: (4.5 + Math.random() * 7.5) * depth,
    depth,
    phase: Math.random() * Math.PI * 2,
    breatheSpeed: 0.6 + Math.random() * 0.7,
    excite: 0,
    membraneSeed: Math.random() * 100,
    hueShift: (Math.random() - 0.5) * 36,
  }
}

function initCells() {
  const count = getTargetCellCount()
  cells = Array.from({ length: count }, () => createCell())
  pulses = []
  ripples = []
}

function computeCurveControl(a: CellNode, b: CellNode, offsetRatio: number) {
  const mx = (a.x + b.x) * 0.5
  const my = (a.y + b.y) * 0.5
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  return {
    cx: mx + nx * len * offsetRatio,
    cy: my + ny * len * offsetRatio,
  }
}

function getCurveOffset(i: number, j: number) {
  // 稳定的伪随机曲率，让树突连线呈自然有机弧度
  const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453
  return ((s - Math.floor(s)) - 0.5) * 0.34
}

function quadPoint(a: CellNode, cx: number, cy: number, b: CellNode, t: number) {
  const mt = 1 - t
  return {
    x: mt * mt * a.x + 2 * mt * t * cx + t * t * b.x,
    y: mt * mt * a.y + 2 * mt * t * cy + t * t * b.y,
  }
}

function spawnPulse(fromIdx?: number) {
  if (pulses.length >= MAX_PULSES || cells.length < 2)
    return

  const start = fromIdx ?? Math.floor(Math.random() * cells.length)
  const a = cells[start]
  const candidates: number[] = []

  for (let i = 0; i < cells.length; i++) {
    if (i === start)
      continue
    const dist = Math.hypot(cells[i].x - a.x, cells[i].y - a.y)
    if (dist < MAX_CONNECTION_DIST)
      candidates.push(i)
  }

  if (candidates.length === 0)
    return

  const target = candidates[Math.floor(Math.random() * candidates.length)]
  pulses.push({
    from: start,
    to: target,
    progress: 0,
    speed: 0.48 + Math.random() * 0.45,
    curveOffset: getCurveOffset(Math.min(start, target), Math.max(start, target)) * (start < target ? 1 : -1),
    hueShift: a.hueShift,
  })
  a.excite = Math.min(1, a.excite + 0.55)
}

function drawOrganicCell(
  c: CellNode,
  t: number,
  dark: boolean,
  baseHue: number,
) {
  if (!ctx)
    return

  const breathe = 1 + Math.sin(t * c.breatheSpeed + c.phase) * 0.1
  const r = c.baseRadius * breathe * (1 + c.excite * 0.22)
  const hue = baseHue + c.hueShift
  const alphaScale = dark ? 0.85 : 0.72

  // 1. 细胞外围柔和光晕（细胞质 / 磷脂膜散射）
  const haloRadius = r * (2.6 + c.excite * 1.1)
  const halo = ctx.createRadialGradient(c.x, c.y, r * 0.2, c.x, c.y, haloRadius)
  if (dark) {
    halo.addColorStop(0, `hsla(${hue}, 58%, 62%, ${(0.14 + c.excite * 0.18) * c.depth * alphaScale})`)
    halo.addColorStop(0.5, `hsla(${hue + 14}, 50%, 50%, ${(0.05 + c.excite * 0.08) * c.depth * alphaScale})`)
    halo.addColorStop(1, `hsla(${hue + 20}, 50%, 40%, 0)`)
  }
  else {
    halo.addColorStop(0, `hsla(${hue}, 42%, 44%, ${(0.11 + c.excite * 0.14) * c.depth * alphaScale})`)
    halo.addColorStop(0.55, `hsla(${hue + 12}, 36%, 48%, ${(0.04 + c.excite * 0.05) * c.depth * alphaScale})`)
    halo.addColorStop(1, `hsla(${hue + 16}, 36%, 50%, 0)`)
  }

  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(c.x, c.y, haloRadius, 0, Math.PI * 2)
  ctx.fill()

  // 2. 有机波动的细胞膜轮廓
  const lobes = 10
  ctx.beginPath()
  for (let k = 0; k <= lobes; k++) {
    const angle = (k / lobes) * Math.PI * 2
    const wobble = 1 + 0.14 * Math.sin(angle * 3 + t * 0.9 + c.membraneSeed)
      + 0.08 * Math.cos(angle * 2 - t * 0.65 + c.phase)
    const px = c.x + Math.cos(angle) * r * wobble
    const py = c.y + Math.sin(angle) * r * wobble
    if (k === 0)
      ctx.moveTo(px, py)
    else
      ctx.lineTo(px, py)
  }
  ctx.closePath()

  ctx.fillStyle = dark
    ? `hsla(${hue}, 48%, 54%, ${(0.08 + c.excite * 0.12) * c.depth * alphaScale})`
    : `hsla(${hue}, 38%, 42%, ${(0.06 + c.excite * 0.10) * c.depth * alphaScale})`
  ctx.fill()

  ctx.strokeStyle = dark
    ? `hsla(${hue}, 62%, 70%, ${(0.22 + c.excite * 0.30) * c.depth * alphaScale})`
    : `hsla(${hue}, 42%, 38%, ${(0.18 + c.excite * 0.22) * c.depth * alphaScale})`
  ctx.lineWidth = (0.7 + c.excite * 0.5) * c.depth
  ctx.stroke()

  // 3. 细胞核（小而清晰的核心）
  const nucleusR = Math.max(1.2, r * 0.32)
  ctx.beginPath()
  ctx.arc(c.x, c.y, nucleusR, 0, Math.PI * 2)
  ctx.fillStyle = dark
    ? `hsla(${hue + 8}, 68%, 76%, ${(0.34 + c.excite * 0.42) * c.depth * alphaScale})`
    : `hsla(${hue + 6}, 46%, 32%, ${(0.26 + c.excite * 0.30) * c.depth * alphaScale})`
  ctx.fill()
}

function update(dt: number, now: number) {
  // 定期自发产生生物电脉冲
  if (now >= nextPulseTime) {
    spawnPulse()
    nextPulseTime = now + 420 + Math.random() * 520
  }

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]

    // 柔和布朗式飘移
    c.vx += Math.sin(now * 0.00035 + c.phase) * 0.004 * c.depth
    c.vy += Math.cos(now * 0.00031 + c.membraneSeed) * 0.004 * c.depth

    // 鼠标微扰：轻微推开或吸引周围细胞并轻度激活
    if (pointer.active) {
      const dx = c.x - pointer.x
      const dy = c.y - pointer.y
      const dist = Math.hypot(dx, dy)
      if (dist > 1 && dist < MOUSE_RADIUS) {
        const force = (1 - dist / MOUSE_RADIUS) * 0.045 * c.depth
        c.vx += (dx / dist) * force
        c.vy += (dy / dist) * force
        c.excite = Math.min(1, c.excite + (1 - dist / MOUSE_RADIUS) * dt * 1.4)
      }
    }

    // 阻尼限制速度，保持优雅缓慢
    const maxSpeed = 0.55 * c.depth
    const speed = Math.hypot(c.vx, c.vy)
    if (speed > maxSpeed) {
      c.vx = (c.vx / speed) * maxSpeed
      c.vy = (c.vy / speed) * maxSpeed
    }
    c.vx *= 0.992
    c.vy *= 0.992

    c.x += c.vx * dt * 60
    c.y += c.vy * dt * 60

    // 柔和边界回绕
    const margin = 40
    if (c.x < -margin)
      c.x = width + margin
    else if (c.x > width + margin)
      c.x = -margin
    if (c.y < -margin)
      c.y = height + margin
    else if (c.y > height + margin)
      c.y = -margin

    c.excite = Math.max(0, c.excite - dt * 0.72)
  }

  // 更新神经脉冲
  for (let i = pulses.length - 1; i >= 0; i--) {
    const p = pulses[i]
    p.progress += p.speed * dt
    if (p.progress >= 1) {
      const target = cells[p.to]
      if (target) {
        target.excite = Math.min(1, target.excite + 0.85)
        // 低概率继续向下一跳传播，模拟神经网络级联激发
        if (Math.random() < 0.36)
          spawnPulse(p.to)
      }
      pulses.splice(i, 1)
    }
  }

  // 更新点击扩散波纹
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]
    r.radius += dt * 210
    r.alpha = Math.max(0, 1 - r.radius / r.maxRadius)
    if (r.radius >= r.maxRadius)
      ripples.splice(i, 1)
  }
}

function draw(now: number, dark: boolean) {
  if (!ctx)
    return

  ctx.clearRect(0, 0, width, height)
  const t = now * 0.001
  const baseHue = dark ? 192 : 204

  // 1. 绘制细胞间突触 / 树突弧线连接
  for (let i = 0; i < cells.length; i++) {
    const a = cells[i]
    for (let j = i + 1; j < cells.length; j++) {
      const b = cells[j]
      const dist = Math.hypot(b.x - a.x, b.y - a.y)
      if (dist > MAX_CONNECTION_DIST)
        continue

      const proximity = 1 - dist / MAX_CONNECTION_DIST
      const exciteBoost = Math.max(a.excite, b.excite)
      const depthAvg = (a.depth + b.depth) * 0.5
      const alpha = proximity * proximity * (dark ? 0.22 + exciteBoost * 0.24 : 0.16 + exciteBoost * 0.18) * depthAvg

      if (alpha < 0.01)
        continue

      const { cx, cy } = computeCurveControl(a, b, getCurveOffset(i, j))
      const hue = baseHue + (a.hueShift + b.hueShift) * 0.5

      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.quadraticCurveTo(cx, cy, b.x, b.y)
      ctx.strokeStyle = dark
        ? `hsla(${hue}, 52%, 64%, ${alpha})`
        : `hsla(${hue}, 36%, 40%, ${alpha})`
      ctx.lineWidth = 0.65 + proximity * 0.65 + exciteBoost * 0.45
      ctx.stroke()
    }
  }

  // 2. 绘制沿突触传导的神经电信号脉冲
  for (const p of pulses) {
    const a = cells[p.from]
    const b = cells[p.to]
    if (!a || !b)
      continue
    const dist = Math.hypot(b.x - a.x, b.y - a.y)
    if (dist > MAX_CONNECTION_DIST * 1.35)
      continue

    const { cx, cy } = computeCurveControl(a, b, p.curveOffset)
    const pt = quadPoint(a, cx, cy, b, p.progress)
    const tailT = Math.max(0, p.progress - 0.18)
    const tail = quadPoint(a, cx, cy, b, tailT)
    const fade = Math.sin(p.progress * Math.PI)
    const hue = baseHue + p.hueShift + 10

    // 拖尾光线
    const grad = ctx.createLinearGradient(tail.x, tail.y, pt.x, pt.y)
    if (dark) {
      grad.addColorStop(0, `hsla(${hue}, 70%, 72%, 0)`)
      grad.addColorStop(1, `hsla(${hue}, 82%, 78%, ${0.42 * fade})`)
    }
    else {
      grad.addColorStop(0, `hsla(${hue}, 52%, 44%, 0)`)
      grad.addColorStop(1, `hsla(${hue}, 58%, 36%, ${0.34 * fade})`)
    }
    ctx.beginPath()
    ctx.moveTo(tail.x, tail.y)
    ctx.quadraticCurveTo(
      (tail.x + pt.x) * 0.5,
      (tail.y + pt.y) * 0.5,
      pt.x,
      pt.y,
    )
    ctx.strokeStyle = grad
    ctx.lineWidth = 1.6
    ctx.stroke()

    // 脉冲光点
    const dotR = 2.1 + fade * 1.1
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, dotR, 0, Math.PI * 2)
    ctx.fillStyle = dark
      ? `hsla(${hue}, 85%, 82%, ${0.55 * fade})`
      : `hsla(${hue}, 58%, 38%, ${0.42 * fade})`
    ctx.fill()
  }

  // 3. 绘制细胞本体
  for (const c of cells)
    drawOrganicCell(c, t, dark, baseHue)

  // 4. 绘制点击激发波纹
  for (const r of ripples) {
    ctx.beginPath()
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2)
    ctx.strokeStyle = dark
      ? `hsla(${baseHue + 10}, 62%, 70%, ${r.alpha * 0.16})`
      : `hsla(${baseHue + 8}, 42%, 40%, ${r.alpha * 0.13})`
    ctx.lineWidth = 1
    ctx.stroke()
  }
}

function handleResize() {
  const canvas = canvasRef.value
  if (!canvas || !ctx)
    return

  dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const target = getTargetCellCount()
  if (cells.length === 0) {
    initCells()
  }
  else if (cells.length < target) {
    while (cells.length < target)
      cells.push(createCell())
  }
  else if (cells.length > target) {
    cells.length = target
  }
}

function handleMouseMove(e: MouseEvent) {
  pointer.x = e.clientX
  pointer.y = e.clientY
  pointer.active = true
}

function handleMouseLeave() {
  pointer.active = false
}

function handlePointerDown(e: PointerEvent) {
  const x = e.clientX
  const y = e.clientY
  ripples.push({
    x,
    y,
    radius: 6,
    maxRadius: 190,
    alpha: 1,
  })

  // 激发点击位置附近的细胞并向外发送神经脉冲
  let fired = 0
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]
    const dist = Math.hypot(c.x - x, c.y - y)
    if (dist < 180) {
      c.excite = Math.min(1, c.excite + 0.9)
      if (fired < 4) {
        spawnPulse(i)
        fired++
      }
    }
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas)
    return

  ctx = canvas.getContext('2d')
  if (!ctx)
    return

  handleResize()

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReducedMotion) {
    draw(0, isDark.value)
    window.addEventListener('resize', handleResize, { passive: true })
    return
  }

  lastTime = performance.now()
  nextPulseTime = lastTime + 500
  enablePointer = isDesktopPointer()

  window.addEventListener('resize', handleResize, { passive: true })
  if (enablePointer) {
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('mouseleave', handleMouseLeave, { passive: true })
    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  }

  const loop = (now: number) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05)
    lastTime = now
    update(dt, now)
    draw(now, isDark.value)
    rafId = requestAnimationFrame(loop)
  }

  rafId = requestAnimationFrame(loop)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', handleResize)
  if (enablePointer) {
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('mouseleave', handleMouseLeave)
    window.removeEventListener('pointerdown', handlePointerDown)
  }
  ctx = null
})
</script>

<template>
  <canvas ref="canvasRef" pointer-events-none fixed inset-0 w-full h-full z--1 />
</template>
