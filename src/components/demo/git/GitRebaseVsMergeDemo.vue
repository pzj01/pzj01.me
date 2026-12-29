<script setup lang="ts">
import gsap from 'gsap'

const mode = ref<'initial' | 'merge' | 'rebase'>('initial')
const stageRef = useTemplateRef('stageRef')
let ctx: gsap.Context | null = null

const description = computed(() => {
  if (mode.value === 'merge')
    return 'Merge 保留完整分叉历史，并生成一个新合并节点 M（不会改写已有提交哈希，对公共分支最安全）。'
  if (mode.value === 'rebase')
    return 'Rebase 将 feature 上的 C “摘下来”重放到 D 后面，生成新提交 C\'（哈希已变），形成干净的线性历史。'
  return '初始分叉：main 推进到 D，feature 分支上也有提交 C。点击按钮对比 Merge 与 Rebase 的区别。'
})

const command = computed(() => {
  if (mode.value === 'merge')
    return 'git switch main && git merge --no-ff feature'
  if (mode.value === 'rebase')
    return 'git switch feature && git rebase main'
  return 'git log --all --oneline --graph'
})

function play(next: 'initial' | 'merge' | 'rebase') {
  mode.value = next
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration = prefersReduced ? 0 : 0.55

  nextTick(() => {
    ctx?.add(() => {
      const nodeC = stageRef.value?.querySelector('[data-c]')
      const nodeM = stageRef.value?.querySelector('[data-m]')
      if (next === 'initial' && nodeC) {
        gsap.to(nodeC, { x: 265, y: 145, duration, ease: 'power3.out' })
      }
      if (next === 'merge') {
        if (nodeC)
          gsap.to(nodeC, { x: 265, y: 145, duration: 0.25, ease: 'power2.out' })
        if (nodeM)
          gsap.fromTo(nodeM, { scale: 0, opacity: 0, transformOrigin: 'center center' }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.7)' })
      }
      if (next === 'rebase' && nodeC) {
        gsap.fromTo(nodeC, { x: 265, y: 145 }, { x: 375, y: 68, duration: 0.65, ease: 'power3.inOut' })
      }
    })
  })
}

onMounted(() => {
  ctx = gsap.context(() => {}, stageRef.value || undefined)
})

onUnmounted(() => {
  ctx?.revert()
})
</script>

<template>
  <div class="not-prose my-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div class="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
        交互演示：Merge vs Rebase
      </div>
      <button
        type="button"
        class="text-xs px-2.5 py-1 rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
        @click="play('initial')"
      >
        重置
      </button>
    </div>

    <div ref="stageRef" class="overflow-x-auto rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/60">
      <svg viewBox="0 0 500 190" class="w-full min-w-[440px] h-[180px] block">
        <!-- main 主线 A -> B -> D -->
        <line x1="65" y1="68" x2="165" y2="68" stroke="#10b981" stroke-width="2.5" />
        <line x1="165" y1="68" x2="265" y2="68" stroke="#10b981" stroke-width="2.5" />

        <!-- feature 原线 B -> C -->
        <path
          v-if="mode !== 'rebase'"
          d="M 165 68 C 215 68, 215 145, 265 145"
          fill="none"
          stroke="#0ea5e9"
          stroke-width="2.5"
        />

        <!-- merge 线 -->
        <template v-if="mode === 'merge'">
          <line x1="265" y1="68" x2="375" y2="68" stroke="#10b981" stroke-width="2.5" />
          <path d="M 265 145 C 320 145, 320 68, 375 68" fill="none" stroke="#0ea5e9" stroke-width="2.5" />
        </template>

        <!-- rebase 线 D -> C' -->
        <line v-if="mode === 'rebase'" x1="265" y1="68" x2="375" y2="68" stroke="#0ea5e9" stroke-width="2.5" stroke-dasharray="6 4" />

        <!-- A / B / D -->
        <g transform="translate(65, 68)">
          <circle r="17" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2.5" />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">A</text>
        </g>
        <g transform="translate(165, 68)">
          <circle r="17" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2.5" />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">B</text>
        </g>
        <g transform="translate(265, 68)">
          <circle r="17" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2.5" />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">D</text>
          <text y="-28" text-anchor="middle" class="text-[10px] font-mono font-semibold fill-emerald-600 dark:fill-emerald-400">
            {{ mode === 'initial' ? 'main' : '' }}
          </text>
        </g>

        <!-- C / C' (动画平移节点) -->
        <g data-c transform="translate(265, 145)">
          <circle
            r="17"
            fill="#0ea5e9"
            fill-opacity="0.18"
            stroke="#0ea5e9"
            stroke-width="2.5"
            :stroke-dasharray="mode === 'rebase' ? '4 2' : 'none'"
          />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">
            {{ mode === 'rebase' ? "C'" : 'C' }}
          </text>
          <text y="29" text-anchor="middle" class="text-[10px] font-mono font-semibold fill-sky-600 dark:fill-sky-400">
            feature
          </text>
        </g>

        <!-- M 合并节点 -->
        <g v-if="mode === 'merge'" data-m transform="translate(375, 68)">
          <circle r="18" fill="#8b5cf6" fill-opacity="0.2" stroke="#8b5cf6" stroke-width="2.5" />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">M</text>
          <text y="-28" text-anchor="middle" class="text-[10px] font-mono font-semibold fill-emerald-600 dark:fill-emerald-400">main</text>
        </g>
      </svg>
    </div>

    <div class="flex flex-wrap gap-2 mt-3">
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-medium bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 cursor-pointer"
        @click="play('merge')"
      >
        播放 Merge
      </button>
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-medium bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 cursor-pointer"
        @click="play('rebase')"
      >
        播放 Rebase
      </button>
    </div>

    <div class="mt-3 rounded-lg bg-neutral-900 text-neutral-100 dark:bg-neutral-950 px-3.5 py-2.5 text-xs">
      <div class="font-mono text-emerald-400">
        $ {{ command }}
      </div>
      <div class="text-neutral-300 mt-1">
        {{ description }}
      </div>
    </div>
  </div>
</template>
