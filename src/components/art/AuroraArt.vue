<script setup lang="ts">
import type { P5I } from 'p5i'
import { p5i } from 'p5i'

interface AuroraBlob {
  baseX: number
  baseY: number
  radiusRatio: number
  speed: number
  phase: number
  driftX: number
  driftY: number
  noiseOffset: number
  baseHue: number
  hueSpeed: number
  hueRange: number
  darkAlpha: number
  lightAlpha: number
}

// 全局色相流转速度（度/秒），数值越大变色越快
const GLOBAL_HUE_SPEED = 14

// 极光色带/光团配置（归一化坐标，适配不同屏幕尺寸）
const BLOBS: AuroraBlob[] = [
  {
    baseX: 0.2,
    baseY: 0.25,
    radiusRatio: 0.55,
    speed: 0.18,
    phase: 0.2,
    driftX: 0.16,
    driftY: 0.1,
    noiseOffset: 1.7,
    baseHue: 158, // emerald
    hueSpeed: 1.0,
    hueRange: 25,
    darkAlpha: 0.28,
    lightAlpha: 0.3,
  },
  {
    baseX: 0.78,
    baseY: 0.2,
    radiusRatio: 0.6,
    speed: 0.14,
    phase: 1.9,
    driftX: 0.18,
    driftY: 0.12,
    noiseOffset: 5.3,
    baseHue: 192, // cyan
    hueSpeed: 0.85,
    hueRange: 30,
    darkAlpha: 0.24,
    lightAlpha: 0.28,
  },
  {
    baseX: 0.5,
    baseY: 0.45,
    radiusRatio: 0.52,
    speed: 0.16,
    phase: 3.4,
    driftX: 0.2,
    driftY: 0.11,
    noiseOffset: 9.1,
    baseHue: 238, // indigo
    hueSpeed: 1.15,
    hueRange: 35,
    darkAlpha: 0.24,
    lightAlpha: 0.24,
  },
  {
    baseX: 0.32,
    baseY: 0.78,
    radiusRatio: 0.5,
    speed: 0.12,
    phase: 4.8,
    driftX: 0.15,
    driftY: 0.09,
    noiseOffset: 13.4,
    baseHue: 278, // violet
    hueSpeed: 0.9,
    hueRange: 28,
    darkAlpha: 0.2,
    lightAlpha: 0.22,
  },
  {
    baseX: 0.75,
    baseY: 0.72,
    radiusRatio: 0.48,
    speed: 0.15,
    phase: 2.6,
    driftX: 0.14,
    driftY: 0.12,
    noiseOffset: 17.8,
    baseHue: 172, // teal
    hueSpeed: 1.05,
    hueRange: 32,
    darkAlpha: 0.22,
    lightAlpha: 0.26,
  },
]

const container = useTemplateRef('auroraContainer')
let _p5i: P5I | undefined
let startTime = 0

onMounted(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  startTime = performance.now()

  _p5i = p5i({
    setup({ createCanvas, windowWidth, windowHeight, noLoop, noiseSeed }) {
      createCanvas(windowWidth, windowHeight)
      noiseSeed(Date.now())

      if (prefersReducedMotion)
        noLoop()
    },
    draw({ clear, width, height, noise, drawingContext }) {
      clear()

      const ctx = drawingContext as CanvasRenderingContext2D
      const t = (performance.now() - startTime) / 1000
      const dark = document.documentElement.classList.contains('dark')
      const minSide = Math.max(width, height)

      // 深浅模式各自的饱和度与亮度，确保任何色相下都柔和耐看
      const saturation = dark ? 82 : 78
      const lightness = dark ? 56 : 74

      ctx.save()
      ctx.globalCompositeOperation = dark ? 'screen' : 'source-over'

      for (const b of BLOBS) {
        // 噪声 + 正弦复合运动，让极光柔和平缓地流动
        const nx = noise(b.noiseOffset, t * 0.08) * 2 - 1
        const ny = noise(b.noiseOffset + 10, t * 0.08) * 2 - 1

        const cx = (b.baseX + Math.sin(t * b.speed + b.phase) * b.driftX + nx * 0.06) * width
        const cy = (b.baseY + Math.cos(t * b.speed * 0.85 + b.phase) * b.driftY + ny * 0.06) * height
        const pulse = 0.9 + 0.15 * Math.sin(t * b.speed * 1.3 + b.phase)
        const radius = minSide * b.radiusRatio * pulse

        // 随时间持续流转色相，并叠加一点正弦摆动避免色块同步单调变化
        const hue = (b.baseHue + t * GLOBAL_HUE_SPEED * b.hueSpeed + Math.sin(t * 0.25 + b.phase) * b.hueRange) % 360
        const alpha = dark ? b.darkAlpha : b.lightAlpha

        // 轻微椭圆拉伸，形成极光丝带质感
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(Math.sin(t * b.speed * 0.5 + b.phase) * 0.25)
        ctx.scale(1.35, 0.78)

        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
        gradient.addColorStop(0, `hsla(${hue.toFixed(1)}, ${saturation}%, ${lightness}%, ${alpha})`)
        gradient.addColorStop(0.45, `hsla(${((hue + 24) % 360).toFixed(1)}, ${saturation}%, ${lightness}%, ${(alpha * 0.45).toFixed(3)})`)
        gradient.addColorStop(1, `hsla(${((hue + 48) % 360).toFixed(1)}, ${saturation}%, ${lightness}%, 0)`)

        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(0, 0, radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      ctx.restore()
    },
    windowResized({ resizeCanvas, windowWidth, windowHeight }) {
      resizeCanvas(windowWidth, windowHeight)
    },
  }, container.value!)
})

onUnmounted(() => {
  _p5i?.unmount()
})
</script>

<template>
  <div ref="auroraContainer" pointer-events-none fixed inset-0 z--1 overflow-hidden class="aurora-layer" />
</template>

<style scoped>
.aurora-layer {
  filter: blur(56px);
  will-change: transform;
}
</style>
