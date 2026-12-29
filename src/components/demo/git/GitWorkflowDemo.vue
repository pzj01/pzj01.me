<script setup lang="ts">
import gsap from 'gsap'

type AreaKey = 'working' | 'staging' | 'local' | 'remote'

interface AreaInfo {
  key: AreaKey
  label: string
  en: string
  desc: string
  colorClass: string
}

const AREAS: AreaInfo[] = [
  {
    key: 'working',
    label: '工作区',
    en: 'Working Tree',
    desc: '你正在编辑的文件',
    colorClass: 'border-amber-400/50 bg-amber-50/70 dark:bg-amber-950/25',
  },
  {
    key: 'staging',
    label: '暂存区',
    en: 'Staging Area',
    desc: '准备下次提交的草稿箱',
    colorClass: 'border-sky-400/50 bg-sky-50/70 dark:bg-sky-950/25',
  },
  {
    key: 'local',
    label: '本地仓库',
    en: 'Local Repo',
    desc: '已保存的版本历史',
    colorClass: 'border-emerald-400/50 bg-emerald-50/70 dark:bg-emerald-950/25',
  },
  {
    key: 'remote',
    label: '远程仓库',
    en: 'Remote Repo',
    desc: '云端团队共享仓库',
    colorClass: 'border-violet-400/50 bg-violet-50/70 dark:bg-violet-950/25',
  },
]

const STATUS_META = {
  untracked: { text: '未跟踪', badge: 'bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200' },
  modified: { text: '已修改', badge: 'bg-amber-200 text-amber-900 dark:bg-amber-900/70 dark:text-amber-200' },
  staged: { text: '已暂存', badge: 'bg-sky-200 text-sky-900 dark:bg-sky-900/70 dark:text-sky-200' },
  committed: { text: '已提交', badge: 'bg-emerald-200 text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200' },
  synced: { text: '已同步', badge: 'bg-violet-200 text-violet-900 dark:bg-violet-900/70 dark:text-violet-200' },
} as const

type FileStatus = keyof typeof STATUS_META

const currentArea = ref<AreaKey>('working')
const fileStatus = ref<FileStatus>('untracked')
const version = ref(1)
const lastCommand = ref('touch app.ts')
const explanation = ref('新创建了 app.ts，此时它只在工作区中，Git 尚未跟踪它。')
const trackRef = useTemplateRef('trackRef')
const cardRef = useTemplateRef('cardRef')

let ctx: gsap.Context | null = null

const areaIndex = computed(() => AREAS.findIndex(a => a.key === currentArea.value))

function animateCardTo(area: AreaKey, pulseColor = false) {
  const el = cardRef.value
  const track = trackRef.value
  if (!el || !track)
    return

  const index = AREAS.findIndex(a => a.key === area)
  const slotWidth = track.clientWidth / AREAS.length
  const targetX = index * slotWidth + slotWidth / 2 - el.offsetWidth / 2

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReduced) {
    gsap.set(el, { x: targetX, scale: 1 })
    return
  }

  ctx?.add(() => {
    const tl = gsap.timeline()
    tl.to(el, {
      x: targetX,
      duration: 0.55,
      ease: 'power3.out',
    })
    if (pulseColor) {
      tl.fromTo(el, { scale: 1 }, { scale: 1.08, duration: 0.16, yoyo: true, repeat: 1, ease: 'power1.inOut' }, '-=0.25')
    }
  })
}

function editFile() {
  currentArea.value = 'working'
  fileStatus.value = 'modified'
  version.value += 1
  lastCommand.value = `// 修改 app.ts (v${version.value})`
  explanation.value = '你在编辑器里修改了文件，改动只存在于「工作区」，还没放入暂存区。'
  animateCardTo('working', true)
}

function stageFile() {
  if (currentArea.value !== 'working')
    return
  currentArea.value = 'staging'
  fileStatus.value = 'staged'
  lastCommand.value = 'git add app.ts'
  explanation.value = '改动已拍快照放入「暂存区」，你可以在这里挑选哪些改动一起提交。'
  animateCardTo('staging', true)
}

function commitFile() {
  if (currentArea.value !== 'staging')
    return
  currentArea.value = 'local'
  fileStatus.value = 'committed'
  lastCommand.value = `git commit -m "feat: update app v${version.value}"`
  explanation.value = '暂存区的内容已永久写入「本地仓库」，生成一条带哈希值的版本记录。'
  animateCardTo('local', true)
}

function pushFile() {
  if (currentArea.value !== 'local')
    return
  currentArea.value = 'remote'
  fileStatus.value = 'synced'
  lastCommand.value = 'git push origin main'
  explanation.value = '本地提交已上传至「远程仓库」，队友现在可以看到你的最新代码。'
  animateCardTo('remote', true)
}

function pullFile() {
  currentArea.value = 'working'
  fileStatus.value = 'synced'
  version.value += 1
  lastCommand.value = 'git pull origin main'
  explanation.value = `从远程仓库拉取了队友的新提交（v${version.value}），并更新到你的本地与工作区。`
  animateCardTo('working', true)
}

function resetDemo() {
  currentArea.value = 'working'
  fileStatus.value = 'untracked'
  version.value = 1
  lastCommand.value = 'touch app.ts'
  explanation.value = '已重置：新创建的 app.ts 位于工作区，点击下方按钮体验流转过程。'
  animateCardTo('working')
}

function syncPosition() {
  const el = cardRef.value
  const track = trackRef.value
  if (!el || !track)
    return
  const slotWidth = track.clientWidth / AREAS.length
  const targetX = areaIndex.value * slotWidth + slotWidth / 2 - el.offsetWidth / 2
  gsap.set(el, { x: targetX })
}

onMounted(() => {
  ctx = gsap.context(() => {}, trackRef.value || undefined)
  nextTick(() => syncPosition())
  window.addEventListener('resize', syncPosition, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('resize', syncPosition)
  ctx?.revert()
})
</script>

<template>
  <div class="not-prose my-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
      <div class="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
        交互演示：Git 四大区域流转
      </div>
      <button
        type="button"
        class="text-xs px-2.5 py-1 rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
        @click="resetDemo"
      >
        重置
      </button>
    </div>

    <div class="overflow-x-auto pb-2">
      <div class="min-w-[560px]">
        <!-- 四个区域 -->
        <div class="grid grid-cols-4 gap-2.5">
          <div
            v-for="area in AREAS"
            :key="area.key"
            class="rounded-lg border p-3 text-center transition-all duration-300"
            :class="[
              area.colorClass,
              currentArea === area.key ? 'ring-2 ring-emerald-500/50 scale-[1.01]' : 'opacity-75',
            ]"
          >
            <div class="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
              {{ area.label }}
            </div>
            <div class="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
              {{ area.en }}
            </div>
            <div class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
              {{ area.desc }}
            </div>
          </div>
        </div>

        <!-- 动画轨道 -->
        <div ref="trackRef" class="relative h-20 mt-3 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 bg-white/60 dark:bg-neutral-950/40 flex items-center">
          <div
            ref="cardRef"
            class="absolute left-0 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 shadow-sm w-[124px] text-center will-change-transform"
          >
            <div class="text-xs font-mono font-semibold text-neutral-800 dark:text-neutral-100">
              app.ts <span class="text-neutral-400">v{{ version }}</span>
            </div>
            <div
              class="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium"
              :class="STATUS_META[fileStatus].badge"
            >
              {{ STATUS_META[fileStatus].text }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 控制按钮 -->
    <div class="flex flex-wrap gap-2 mt-3">
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-colors cursor-pointer"
        @click="editFile"
      >
        修改文件
      </button>
      <button
        type="button"
        :disabled="currentArea !== 'working'"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        @click="stageFile"
      >
        git add
      </button>
      <button
        type="button"
        :disabled="currentArea !== 'staging'"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        @click="commitFile"
      >
        git commit
      </button>
      <button
        type="button"
        :disabled="currentArea !== 'local'"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        @click="pushFile"
      >
        git push
      </button>
      <button
        type="button"
        class="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-neutral-500/15 text-neutral-700 dark:text-neutral-200 border border-neutral-500/30 hover:bg-neutral-500/25 transition-colors cursor-pointer"
        @click="pullFile"
      >
        git pull
      </button>
    </div>

    <!-- 当前命令与说明 -->
    <div class="mt-3 rounded-lg bg-neutral-900 text-neutral-100 dark:bg-neutral-950 px-3.5 py-2.5 text-xs">
      <div class="font-mono text-emerald-400">
        $ {{ lastCommand }}
      </div>
      <div class="text-neutral-300 mt-1">
        {{ explanation }}
      </div>
    </div>
  </div>
</template>
