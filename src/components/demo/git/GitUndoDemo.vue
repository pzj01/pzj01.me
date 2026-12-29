<script setup lang="ts">
import gsap from 'gsap'

type UndoMode = 'init' | 'soft' | 'mixed' | 'hard' | 'revert'

const mode = ref<UndoMode>('init')
const stageRef = useTemplateRef('stageRef')
let ctx: gsap.Context | null = null

const HEAD_POS: Record<UndoMode, number> = {
  init: 300,
  soft: 195,
  mixed: 195,
  hard: 195,
  revert: 405,
}

const META: Record<UndoMode, { cmd: string, desc: string, staging: string, working: string, stagingClass: string, workingClass: string }> = {
  init: {
    cmd: 'git log --oneline',
    desc: '当前 HEAD 指向最新提交 C3，三个区域内容一致（干净状态）。',
    staging: '与 C3 一致',
    working: '与 C3 一致',
    stagingClass: 'border-emerald-400/50 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-200',
    workingClass: 'border-emerald-400/50 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-200',
  },
  soft: {
    cmd: 'git reset --soft C2',
    desc: '只把 HEAD 退回 C2；C3 的改动仍保留在「暂存区」，适合想重写提交信息或合并提交。',
    staging: '保留 C3 改动（已暂存）',
    working: '保留 C3 改动',
    stagingClass: 'border-sky-400/60 bg-sky-50/80 dark:bg-sky-950/30 text-sky-800 dark:text-sky-200',
    workingClass: 'border-sky-400/60 bg-sky-50/80 dark:bg-sky-950/30 text-sky-800 dark:text-sky-200',
  },
  mixed: {
    cmd: 'git reset --mixed C2  # 默认模式',
    desc: 'HEAD 退回 C2，暂存区被清空，但 C3 的代码仍安全保留在「工作区」。',
    staging: '已清空（回到 C2）',
    working: '保留 C3 改动（未暂存）',
    stagingClass: 'border-neutral-300 dark:border-neutral-700 bg-neutral-100/80 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300',
    workingClass: 'border-amber-400/60 bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200',
  },
  hard: {
    cmd: 'git reset --hard C2  # 慎用！',
    desc: 'HEAD、暂存区、工作区全部强行回到 C2，C3 的未推送改动会立即从工作区消失。',
    staging: '已重置为 C2',
    working: 'C3 改动已丢弃！',
    stagingClass: 'border-rose-400/60 bg-rose-50/80 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200',
    workingClass: 'border-rose-400/60 bg-rose-50/80 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200',
  },
  revert: {
    cmd: 'git revert C3',
    desc: '不改写历史，而是在 C3 后新增一个「反向抵消提交 C3\'」。适合已经 push 到远程的公共分支。',
    staging: '与 C3\' 一致（干净）',
    working: '与 C3\' 一致（干净）',
    stagingClass: 'border-violet-400/60 bg-violet-50/80 dark:bg-violet-950/30 text-violet-800 dark:text-violet-200',
    workingClass: 'border-violet-400/60 bg-violet-50/80 dark:bg-violet-950/30 text-violet-800 dark:text-violet-200',
  },
}

const current = computed(() => META[mode.value])

function selectMode(next: UndoMode) {
  mode.value = next
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration = prefersReduced ? 0 : 0.48

  nextTick(() => {
    ctx?.add(() => {
      const head = stageRef.value?.querySelector('[data-head]')
      if (head)
        gsap.to(head, { x: HEAD_POS[next], duration, ease: 'power3.out' })

      const rev = stageRef.value?.querySelector('[data-revert]')
      if (rev && next === 'revert') {
        gsap.fromTo(rev, { scale: 0, opacity: 0, transformOrigin: 'center center' }, { scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(1.7)' })
      }
    })
  })
}

onMounted(() => {
  ctx = gsap.context(() => {}, stageRef.value || undefined)
  selectMode('init')
})

onUnmounted(() => {
  ctx?.revert()
})
</script>

<template>
  <div class="not-prose my-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div class="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
        交互演示：reset 三模式 vs revert
      </div>
      <button
        type="button"
        class="text-xs px-2.5 py-1 rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
        @click="selectMode('init')"
      >
        重置
      </button>
    </div>

    <div ref="stageRef" class="overflow-x-auto rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/60">
      <svg viewBox="0 0 500 130" class="w-full min-w-[440px] h-[126px] block">
        <!-- 主线 -->
        <line x1="90" y1="78" x2="195" y2="78" stroke="#10b981" stroke-width="2.5" />
        <line
          x1="195"
          y1="78"
          x2="300"
          y2="78"
          :stroke="mode === 'hard' || mode === 'mixed' || mode === 'soft' ? '#94a3b8' : '#10b981'"
          stroke-width="2.5"
          :stroke-dasharray="mode === 'hard' || mode === 'mixed' || mode === 'soft' ? '5 4' : 'none'"
        />
        <line v-if="mode === 'revert'" x1="300" y1="78" x2="405" y2="78" stroke="#8b5cf6" stroke-width="2.5" />

        <!-- C1 / C2 / C3 -->
        <g transform="translate(90, 78)">
          <circle r="18" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2.5" />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">C1</text>
        </g>
        <g transform="translate(195, 78)">
          <circle r="18" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2.5" />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">C2</text>
        </g>
        <g
          transform="translate(300, 78)"
          :opacity="mode === 'hard' ? 0.3 : mode === 'soft' || mode === 'mixed' ? 0.55 : 1"
        >
          <circle
            r="18"
            :fill="mode === 'hard' ? '#ef4444' : '#10b981'"
            fill-opacity="0.16"
            :stroke="mode === 'hard' ? '#ef4444' : '#10b981'"
            stroke-width="2.5"
            :stroke-dasharray="mode === 'soft' || mode === 'mixed' ? '4 3' : 'none'"
          />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">C3</text>
        </g>

        <!-- C3' revert 节点 -->
        <g v-if="mode === 'revert'" data-revert transform="translate(405, 78)">
          <circle r="18" fill="#8b5cf6" fill-opacity="0.18" stroke="#8b5cf6" stroke-width="2.5" />
          <text text-anchor="middle" dominant-baseline="central" class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100">C3'</text>
        </g>

        <!-- HEAD 指针 -->
        <g data-head transform="translate(300, 32)">
          <rect x="-25" y="-12" width="50" height="20" rx="5" fill="#f59e0b" />
          <text text-anchor="middle" y="2" class="text-[10px] font-mono font-bold fill-neutral-950">HEAD</text>
          <path d="M 0 8 L 0 26" stroke="#f59e0b" stroke-width="2" />
        </g>
      </svg>
    </div>

    <!-- 暂存区 & 工作区状态 -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3 text-xs">
      <div class="rounded-lg border px-3 py-2 transition-colors duration-300" :class="current.stagingClass">
        <div class="font-semibold">
          暂存区（Staging）
        </div>
        <div class="mt-0.5 opacity-90">
          {{ current.staging }}
        </div>
      </div>
      <div class="rounded-lg border px-3 py-2 transition-colors duration-300" :class="current.workingClass">
        <div class="font-semibold">
          工作区（Working）
        </div>
        <div class="mt-0.5 opacity-90">
          {{ current.working }}
        </div>
      </div>
    </div>

    <!-- 按钮 -->
    <div class="flex flex-wrap gap-2 mt-3">
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 cursor-pointer"
        @click="selectMode('soft')"
      >
        reset --soft
      </button>
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
        @click="selectMode('mixed')"
      >
        reset --mixed
      </button>
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 cursor-pointer"
        @click="selectMode('hard')"
      >
        reset --hard
      </button>
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 cursor-pointer"
        @click="selectMode('revert')"
      >
        revert C3
      </button>
    </div>

    <div class="mt-3 rounded-lg bg-neutral-900 text-neutral-100 dark:bg-neutral-950 px-3.5 py-2.5 text-xs">
      <div class="font-mono text-emerald-400">
        $ {{ current.cmd }}
      </div>
      <div class="text-neutral-300 mt-1">
        {{ current.desc }}
      </div>
    </div>
  </div>
</template>
