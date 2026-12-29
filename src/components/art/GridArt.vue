<script setup lang="ts">
import type { P5I } from 'p5i'
import { p5i } from 'p5i'

interface GridPoint {
  originX: number
  originY: number
  x: number
  y: number
  energy: number
}

// 紧凑固定网格 + 柔和磁场扰动参数（保持克制，不干扰阅读）
const GAP = 30
const MOUSE_RADIUS = 165
const MOUSE_STRENGTH = 14
const POLE_RADIUS = 220
const POLE_STRENGTH = 12

const container = useTemplateRef('gridContainer')
let grid: GridPoint[][] = []
let cols = 0
let rows = 0
let _p5i: P5I | undefined
let startTime = 0
let enablePointer = false
const pointer = { x: -9999, y: -9999, smoothX: -9999, smoothY: -9999, active: false }

function handleMouseMove(e: MouseEvent) {
  if (!pointer.active) {
    pointer.smoothX = e.clientX
    pointer.smoothY = e.clientY
  }
  pointer.x = e.clientX
  pointer.y = e.clientY
  pointer.active = true
}

function handleMouseLeave() {
  pointer.active = false
}

function rebuildGrid(width: number, height: number) {
  grid = []
  cols = Math.ceil(width / GAP) + 2
  rows = Math.ceil(height / GAP) + 2

  for (let r = 0; r <= rows; r++) {
    const row: GridPoint[] = []
    const y = (r - 1) * GAP
    for (let c = 0; c <= cols; c++) {
      const x = (c - 1) * GAP
      row.push({ originX: x, originY: y, x, y, energy: 0 })
    }
    grid.push(row)
  }
}

onMounted(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  enablePointer = isDesktopPointer()
  startTime = performance.now()

  if (enablePointer) {
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('mouseleave', handleMouseLeave)
  }

  _p5i = p5i({
    setup({ createCanvas, windowWidth, windowHeight, noLoop }) {
      createCanvas(windowWidth, windowHeight)
      rebuildGrid(windowWidth, windowHeight)

      if (prefersReducedMotion)
        noLoop()
    },
    draw({ clear, width, height, drawingContext }) {
      clear()

      const ctx = drawingContext as CanvasRenderingContext2D
      const t = prefersReducedMotion ? 0 : (performance.now() - startTime) / 1000
      const dark = isDark.value
      const lineRgb = dark ? '255, 255, 255' : '15, 23, 42'
      const baseLineAlpha = dark ? 0.055 : 0.042
      const dotBaseAlpha = dark ? 0.11 : 0.085
      const accentRgb = dark ? '52, 211, 153' : '16, 185, 129' // emerald

      // 平滑桌面端鼠标位置，使磁场过渡更自然
      if (enablePointer && pointer.active) {
        pointer.smoothX += (pointer.x - pointer.smoothX) * 0.12
        pointer.smoothY += (pointer.y - pointer.smoothY) * 0.12
      }

      // 两个缓慢游走的虚拟磁极（李萨如轨迹），营造持续轻柔的磁场呼吸感
      const pole1X = width * (0.5 + 0.34 * Math.sin(t * 0.23))
      const pole1Y = height * (0.5 + 0.28 * Math.cos(t * 0.19))
      const pole2X = width * (0.5 + 0.36 * Math.cos(t * 0.17 + 1.4))
      const pole2Y = height * (0.5 + 0.3 * Math.sin(t * 0.21 + 0.8))

      // 1. 计算磁场位移与能量（双游走磁极 + 涟漪脉冲 + 桌面端鼠标磁极）
      for (let r = 0; r <= rows; r++) {
        const row = grid[r]
        for (let c = 0; c <= cols; c++) {
          const p = row[c]
          let dx = 0
          let dy = 0
          let energy = 0

          // 极弱的全局正弦磁感波
          const wave = Math.sin(p.originX * 0.006 + t * 0.8) * Math.cos(p.originY * 0.006 - t * 0.6)
          dx += wave * 2.2
          dy += Math.cos(p.originX * 0.005 - t * 0.7) * 2.2

          // 磁极 1（排斥 + 轻微切向旋涡）
          const p1x = p.originX - pole1X
          const p1y = p.originY - pole1Y
          const d1 = Math.hypot(p1x, p1y)
          if (d1 < POLE_RADIUS && d1 > 0.001) {
            const f1 = (1 - d1 / POLE_RADIUS) ** 2
            const inv1 = 1 / d1
            dx += (p1x * inv1 * 0.85 - p1y * inv1 * 0.45) * f1 * POLE_STRENGTH
            dy += (p1y * inv1 * 0.85 + p1x * inv1 * 0.45) * f1 * POLE_STRENGTH
            energy = Math.max(energy, f1 * 0.52)
          }

          // 磁极 2（吸引 + 反向旋涡）
          const p2x = pole2X - p.originX
          const p2y = pole2Y - p.originY
          const d2 = Math.hypot(p2x, p2y)
          if (d2 < POLE_RADIUS && d2 > 0.001) {
            const f2 = (1 - d2 / POLE_RADIUS) ** 2
            const inv2 = 1 / d2
            dx += (p2x * inv2 * 0.8 + p2y * inv2 * 0.4) * f2 * POLE_STRENGTH * 0.9
            dy += (p2y * inv2 * 0.8 - p2x * inv2 * 0.4) * f2 * POLE_STRENGTH * 0.9
            energy = Math.max(energy, f2 * 0.48)
          }

          // 桌面端鼠标磁场交互
          if (enablePointer && pointer.active) {
            const mx = p.originX - pointer.smoothX
            const my = p.originY - pointer.smoothY
            const dist = Math.hypot(mx, my)
            if (dist < MOUSE_RADIUS && dist > 0.001) {
              const force = (1 - dist / MOUSE_RADIUS) ** 2
              const inv = 1 / dist
              dx += mx * inv * force * MOUSE_STRENGTH
              dy += my * inv * force * MOUSE_STRENGTH
              energy = Math.max(energy, force * 0.92)
            }
          }

          p.x = p.originX + dx
          p.y = p.originY + dy
          p.energy = energy
        }
      }

      // 2. 批量绘制固定网格线
      ctx.strokeStyle = `rgba(${lineRgb}, ${baseLineAlpha})`
      ctx.lineWidth = 1
      ctx.beginPath()

      for (let r = 0; r <= rows; r++) {
        const row = grid[r]
        ctx.moveTo(row[0].x, row[0].y)
        for (let c = 1; c <= cols; c++)
          ctx.lineTo(row[c].x, row[c].y)
      }

      for (let c = 0; c <= cols; c++) {
        ctx.moveTo(grid[0][c].x, grid[0][c].y)
        for (let r = 1; r <= rows; r++)
          ctx.lineTo(grid[r][c].x, grid[r][c].y)
      }

      ctx.stroke()

      // 3. 绘制交叉点（磁场能量较高处柔和点亮为 emerald）
      for (let r = 0; r <= rows; r++) {
        const row = grid[r]
        for (let c = 0; c <= cols; c++) {
          const p = row[c]
          if (p.energy > 0.03) {
            ctx.fillStyle = `rgba(${accentRgb}, ${(dotBaseAlpha + p.energy * (dark ? 0.36 : 0.32)).toFixed(3)})`
            ctx.beginPath()
            ctx.arc(p.x, p.y, 1.0 + p.energy * 1.15, 0, Math.PI * 2)
            ctx.fill()
          }
          else {
            ctx.fillStyle = `rgba(${lineRgb}, ${dotBaseAlpha})`
            ctx.fillRect(p.x - 0.7, p.y - 0.7, 1.4, 1.4)
          }
        }
      }
    },
    windowResized({ resizeCanvas, windowWidth, windowHeight }) {
      resizeCanvas(windowWidth, windowHeight)
      rebuildGrid(windowWidth, windowHeight)
    },
  }, container.value!)
})

onUnmounted(() => {
  if (enablePointer) {
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('mouseleave', handleMouseLeave)
  }
  grid = []
  _p5i?.unmount()
})
</script>

<template>
  <div ref="gridContainer" pointer-events-none fixed inset-0 z--1 />
</template>
