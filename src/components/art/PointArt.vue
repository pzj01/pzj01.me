<script setup lang="ts">
import type { P5I } from 'p5i'
import type { Point as _Point } from '../../utils'
import { p5i } from 'p5i'

interface Point extends _Point {
  originX: number
  originY: number
  baseAlpha: number
  baseSize: number
  twinkle: boolean
  twinkleSpeed: number
  twinklePhase: number
}

// 点间距与基础外观（直径控制在小巧范围内）
const GAP = 30
const MIN_BASE_SIZE = 0.9
const MAX_BASE_SIZE = 2.1
const SIZE_AMPLITUDE = 0.85
const MAX_DIAMETER = 3.2
const GRAY = 135
const MIN_ALPHA = 0.2
const MAX_ALPHA = 0.88

// 随机一部分点进行忽明忽暗的呼吸闪烁
const TWINKLE_RATIO = 0.35

// 波浪算法参数：D(x, y, t) = A1*sin(k1*x + φ1*t) + A2*sin(k2*y + φ2*t) + A3*N(x, y, t)
const A1 = 1.0
const K1 = 0.0085
const PHI1 = 0.9

const A2 = 0.85
const K2 = 0.011
const PHI2 = 0.65

const A3 = 0.75
const NOISE_SCALE = 0.0032
const NOISE_SPEED = 0.14

const MAX_D = A1 + A2 + A3
// 波浪位移幅度（px）
const WAVE_OFFSET_X = 14
const WAVE_OFFSET_Y = 20

const container = useTemplateRef('p5iContainer')
const points: Point[] = []
let _p5i: P5I | undefined
let startTime = 0

onMounted(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  startTime = performance.now()

  _p5i = p5i({
    setup({ createCanvas, windowWidth, windowHeight, noFill, noiseSeed, noLoop }) {
      createCanvas(windowWidth, windowHeight)
      noFill()
      noiseSeed(Date.now())
      rebuildPoints(windowWidth, windowHeight)

      if (prefersReducedMotion)
        noLoop()
    },
    draw({ clear, width, height, noise, drawingContext }) {
      clear()

      const t = (performance.now() - startTime) / 1000
      const ctx = drawingContext as CanvasRenderingContext2D

      for (const p of points) {
        // 使用原始坐标采样，避免帧间反馈抖动
        const ox = p.originX
        const oy = p.originY

        // N(x, y, t) 归一化到 [-1, 1]
        const n = noise(ox * NOISE_SCALE, oy * NOISE_SCALE, t * NOISE_SPEED) * 2 - 1

        // D(x, y, t) = A1*sin(k1*x + φ1*t) + A2*sin(k2*y + φ2*t) + A3*N(x, y, t)
        const d = A1 * Math.sin(K1 * ox + PHI1 * t)
          + A2 * Math.sin(K2 * oy + PHI2 * t)
          + A3 * n

        // 将波浪高度归一化到 [0, 1]
        const wave = Math.min(1, Math.max(0, (d / MAX_D) * 0.5 + 0.5))

        p.x = ox + d * WAVE_OFFSET_X
        p.y = oy + d * WAVE_OFFSET_Y

        if (p.x < -GAP || p.x > width + GAP || p.y < -GAP || p.y > height + GAP)
          continue

        // 随机一部分点产生独立的忽明忽暗呼吸感
        const twinkleFactor = p.twinkle
          ? 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * p.twinkleSpeed + p.twinklePhase))
          : 1

        const alpha = (MIN_ALPHA + (MAX_ALPHA - MIN_ALPHA) * wave * p.baseAlpha) * twinkleFactor
        const diameter = Math.min(MAX_DIAMETER, p.baseSize + SIZE_AMPLITUDE * wave * (p.twinkle ? 1.15 : 0.7))
        const radius = diameter * 0.5

        ctx.fillStyle = `rgba(${GRAY}, ${GRAY}, ${GRAY}, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    windowResized({ resizeCanvas, windowWidth, windowHeight }) {
      resizeCanvas(windowWidth, windowHeight)
      rebuildPoints(windowWidth, windowHeight)
    },
  }, container.value!)
})

onUnmounted(() => {
  points.length = 0
  _p5i?.unmount()
})

function rebuildPoints(width: number, height: number) {
  points.length = 0
  const padding = GAP
  for (let x = -padding; x <= width + padding; x += GAP) {
    for (let y = -padding; y <= height + padding; y += GAP) {
      points.push({
        x,
        y,
        originX: x,
        originY: y,
        baseAlpha: 0.55 + Math.random() * 0.45,
        baseSize: MIN_BASE_SIZE + Math.random() * (MAX_BASE_SIZE - MIN_BASE_SIZE),
        twinkle: Math.random() < TWINKLE_RATIO,
        twinkleSpeed: 1.2 + Math.random() * 2.4,
        twinklePhase: Math.random() * Math.PI * 2,
      })
    }
  }
}
</script>

<template>
  <div ref="p5iContainer" pointer-events-none fixed inset-0 z--1 />
</template>
