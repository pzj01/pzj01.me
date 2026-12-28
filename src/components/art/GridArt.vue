<script setup lang="ts">
import type { P5I } from 'p5i'
import { p5i } from 'p5i'

interface GridPoint {
  originX: number
  originY: number
  x: number
  y: number
}

// 紧凑固定网格参数（保持克制，不干扰阅读）
const GAP = 28
const MOUSE_RADIUS = 140
const MOUSE_STRENGTH = 10

const container = useTemplateRef('gridContainer')
let grid: GridPoint[][] = []
let cols = 0
let rows = 0
let _p5i: P5I | undefined
const pointer = { x: -9999, y: -9999, active: false }

function handleMouseMove(e: MouseEvent) {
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
      row.push({ originX: x, originY: y, x, y })
    }
    grid.push(row)
  }
}

onMounted(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  window.addEventListener('mousemove', handleMouseMove, { passive: true })
  window.addEventListener('mouseleave', handleMouseLeave)

  _p5i = p5i({
    setup({ createCanvas, windowWidth, windowHeight, noLoop }) {
      createCanvas(windowWidth, windowHeight)
      rebuildGrid(windowWidth, windowHeight)

      if (prefersReducedMotion)
        noLoop()
    },
    draw({ clear, drawingContext }) {
      clear()

      const ctx = drawingContext as CanvasRenderingContext2D
      const dark = document.documentElement.classList.contains('dark')
      const lineRgb = dark ? '255, 255, 255' : '15, 23, 42'
      const baseLineAlpha = dark ? 0.06 : 0.045
      const dotBaseAlpha = dark ? 0.12 : 0.09
      const accentRgb = dark ? '52, 211, 153' : '16, 185, 129' // emerald

      // 1. 仅在鼠标附近产生局部起伏，其余位置保持静止
      for (let r = 0; r <= rows; r++) {
        const row = grid[r]
        for (let c = 0; c <= cols; c++) {
          const p = row[c]
          let dx = 0
          let dy = 0

          if (pointer.active) {
            const mx = p.originX - pointer.x
            const my = p.originY - pointer.y
            const dist = Math.hypot(mx, my)
            if (dist < MOUSE_RADIUS && dist > 0.001) {
              const force = (1 - dist / MOUSE_RADIUS) ** 2
              dx = (mx / dist) * force * MOUSE_STRENGTH
              dy = (my / dist) * force * MOUSE_STRENGTH
            }
          }

          p.x = p.originX + dx
          p.y = p.originY + dy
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

      // 3. 绘制交叉点（鼠标附近柔和点亮为 emerald）
      for (let r = 0; r <= rows; r++) {
        const row = grid[r]
        for (let c = 0; c <= cols; c++) {
          const p = row[c]
          let glow = 0
          if (pointer.active) {
            const dist = Math.hypot(p.x - pointer.x, p.y - pointer.y)
            if (dist < MOUSE_RADIUS)
              glow = 1 - dist / MOUSE_RADIUS
          }

          if (glow > 0.02) {
            ctx.fillStyle = `rgba(${accentRgb}, ${(dotBaseAlpha + glow * 0.45).toFixed(3)})`
            ctx.beginPath()
            ctx.arc(p.x, p.y, 1.1 + glow * 1.1, 0, Math.PI * 2)
            ctx.fill()
          }
          else {
            ctx.fillStyle = `rgba(${lineRgb}, ${dotBaseAlpha})`
            ctx.fillRect(p.x - 0.75, p.y - 0.75, 1.5, 1.5)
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
  window.removeEventListener('mousemove', handleMouseMove)
  window.removeEventListener('mouseleave', handleMouseLeave)
  grid = []
  _p5i?.unmount()
})
</script>

<template>
  <div ref="gridContainer" pointer-events-none fixed inset-0 z--1 />
</template>
