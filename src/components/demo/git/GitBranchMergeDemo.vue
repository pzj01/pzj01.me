<script setup lang="ts">
import gsap from 'gsap'

interface CommitNode {
  id: string
  x: number
  y: number
  branch: 'main' | 'feature'
  label: string
}

interface Edge {
  id: string
  d: string
  color: string
}

const activeTab = ref<'graph' | 'conflict'>('graph')
const stageRef = useTemplateRef('stageRef')

const commits = ref<CommitNode[]>([])
const edges = ref<Edge[]>([])
const mainIdx = ref(1)
const featureIdx = ref<number | null>(null)
const currentBranch = ref<'main' | 'feature'>('main')
const lastCommand = ref('git init')
const statusNote = ref('初始提交 C1 与 C2，HEAD 正指向 main 分支。')

const conflictChoice = ref<'none' | 'current' | 'incoming' | 'both'>('none')
let ctx: gsap.Context | null = null
let stepSeq = 2

const headTarget = computed(() => {
  const idx = currentBranch.value === 'main' ? mainIdx.value : featureIdx.value
  return idx !== null ? commits.value[idx] : commits.value[0]
})

const mainNode = computed(() => commits.value[mainIdx.value])
const featureNode = computed(() => (featureIdx.value !== null ? commits.value[featureIdx.value] : null))

function curvePath(a: CommitNode, b: CommitNode) {
  const mx = (a.x + b.x) / 2
  return `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`
}

function animateLatest(nodeId: string, edgeId?: string) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReduced)
    return

  nextTick(() => {
    ctx?.add(() => {
      const nodeEl = stageRef.value?.querySelector(`[data-node="${nodeId}"]`)
      if (nodeEl) {
        gsap.fromTo(nodeEl, { scale: 0, opacity: 0, transformOrigin: 'center center' }, { scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(1.7)' })
      }
      if (edgeId) {
        const edgeEl = stageRef.value?.querySelector(`[data-edge="${edgeId}"]`) as SVGPathElement | null
        if (edgeEl && typeof edgeEl.getTotalLength === 'function') {
          const len = edgeEl.getTotalLength()
          gsap.fromTo(edgeEl, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' })
        }
      }
    })
  })
}

function animatePointers() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  nextTick(() => {
    const headEl = stageRef.value?.querySelector('[data-pointer="head"]')
    const mainEl = stageRef.value?.querySelector('[data-pointer="main"]')
    const featEl = stageRef.value?.querySelector('[data-pointer="feature"]')
    const duration = prefersReduced ? 0 : 0.45

    if (headEl && headTarget.value) {
      gsap.to(headEl, { x: headTarget.value.x, y: headTarget.value.y - 46, duration, ease: 'power3.out' })
    }
    if (mainEl && mainNode.value) {
      gsap.to(mainEl, { x: mainNode.value.x, y: mainNode.value.y + 34, duration, ease: 'power3.out' })
    }
    if (featEl && featureNode.value) {
      gsap.to(featEl, { x: featureNode.value.x, y: featureNode.value.y + 34, duration, ease: 'power3.out' })
    }
  })
}

function resetGraph() {
  stepSeq = 2
  const c1: CommitNode = { id: 'C1', x: 70, y: 100, branch: 'main', label: 'C1' }
  const c2: CommitNode = { id: 'C2', x: 155, y: 100, branch: 'main', label: 'C2' }
  commits.value = [c1, c2]
  edges.value = [
    { id: 'C1-C2', d: curvePath(c1, c2), color: '#10b981' },
  ]
  mainIdx.value = 1
  featureIdx.value = null
  currentBranch.value = 'main'
  lastCommand.value = 'git log --oneline'
  statusNote.value = '当前在 main 分支（指向 C2）。先尝试创建一个 feature 分支吧！'
  animatePointers()
}

function createOrSwitchBranch() {
  if (featureIdx.value === null) {
    featureIdx.value = mainIdx.value
    currentBranch.value = 'feature'
    lastCommand.value = 'git switch -c feature'
    statusNote.value = '已创建并切换到 feature 分支。它目前只是一个指向 C2 的轻量指针，没有复制任何文件！'
  }
  else {
    currentBranch.value = currentBranch.value === 'main' ? 'feature' : 'main'
    lastCommand.value = `git switch ${currentBranch.value}`
    statusNote.value = `HEAD 已移动到 ${currentBranch.value} 分支。`
  }
  animatePointers()
}

function addCommit() {
  if (commits.value.length >= 9) {
    statusNote.value = '画布节点已满，请点击「重置」重新演示。'
    return
  }

  const branch = currentBranch.value
  const parentIdx = branch === 'main' ? mainIdx.value : featureIdx.value!
  const parent = commits.value[parentIdx]
  stepSeq += 1
  const id = branch === 'main' ? `C${stepSeq}` : `F${stepSeq}`
  const maxRight = Math.max(...commits.value.map(c => c.x))
  const nextX = Math.min(590, Math.max(parent.x + 85, maxRight + (branch === 'main' ? 75 : 80)))
  const nextY = branch === 'main' ? 100 : 178

  const node: CommitNode = { id, x: nextX, y: nextY, branch, label: id }
  const edgeId = `${parent.id}-${id}`
  commits.value.push(node)
  edges.value.push({
    id: edgeId,
    d: curvePath(parent, node),
    color: branch === 'main' ? '#10b981' : '#0ea5e9',
  })

  if (branch === 'main')
    mainIdx.value = commits.value.length - 1
  else
    featureIdx.value = commits.value.length - 1

  lastCommand.value = `git commit -m "feat: ${id}"`
  statusNote.value = `在 ${branch} 分支新增提交 ${id}，${branch} 指针与 HEAD 一同前移。`
  animateLatest(id, edgeId)
  animatePointers()
}

function mergeFastForward() {
  if (featureIdx.value === null || featureIdx.value === mainIdx.value) {
    statusNote.value = '请先在 feature 分支上新增至少 1 个提交，再演示合并。'
    return
  }
  // 只有 main 没有新增分叉提交时才是 Fast-Forward
  if (mainNode.value.y === 100 && mainIdx.value > 1 && commits.value[mainIdx.value].id.startsWith('C')) {
    const fNode = commits.value[featureIdx.value]
    const hasDiverged = commits.value.some((c, i) => i <= mainIdx.value && c.branch === 'main' && c.x >= fNode.x - 10)
    if (hasDiverged) {
      statusNote.value = 'main 也有新提交，已经分叉，无法 Fast-Forward，请点击「Merge Commit (--no-ff)」。'
      return
    }
  }
  currentBranch.value = 'main'
  mainIdx.value = featureIdx.value
  lastCommand.value = 'git switch main && git merge feature'
  statusNote.value = 'Fast-Forward（快进合并）：main 分支没有新提交，指针直接往前挪动到 feature 最新节点，历史保持一条直线。'
  animatePointers()
}

function mergeNoFF() {
  if (featureIdx.value === null || featureIdx.value === mainIdx.value) {
    statusNote.value = '请先在 feature 分支上新增至少 1 个提交，再演示合并。'
    return
  }
  if (commits.value.length >= 10) {
    statusNote.value = '画布节点已满，请点击「重置」重新演示。'
    return
  }
  const mParent = commits.value[mainIdx.value]
  const fParent = commits.value[featureIdx.value]
  const nextX = Math.min(600, Math.max(mParent.x, fParent.x) + 85)
  const id = `M${++stepSeq}`
  const mergeNode: CommitNode = { id, x: nextX, y: 100, branch: 'main', label: id }
  const e1 = `${mParent.id}-${id}`
  const e2 = `${fParent.id}-${id}`
  commits.value.push(mergeNode)
  edges.value.push(
    { id: e1, d: curvePath(mParent, mergeNode), color: '#10b981' },
    { id: e2, d: curvePath(fParent, mergeNode), color: '#0ea5e9' },
  )
  currentBranch.value = 'main'
  mainIdx.value = commits.value.length - 1
  lastCommand.value = 'git switch main && git merge --no-ff feature'
  statusNote.value = `生成合并提交 ${id}，同时指向两个父提交，完整保留了分支开发的历史脉络。`
  animateLatest(id, e2)
  animatePointers()
}

const resolvedCode = computed(() => {
  if (conflictChoice.value === 'current')
    return `const title = '我的博客'`
  if (conflictChoice.value === 'incoming')
    return `const title = '技术与生活'`
  if (conflictChoice.value === 'both')
    return `const title = '我的博客 · 技术与生活'`
  return ''
})

onMounted(() => {
  ctx = gsap.context(() => {}, stageRef.value || undefined)
  resetGraph()
})

onUnmounted(() => {
  ctx?.revert()
})
</script>

<template>
  <div class="not-prose my-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4 sm:p-5">
    <!-- Tab 切换 -->
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
      <div class="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-700 p-0.5 bg-white/70 dark:bg-neutral-950/60">
        <button
          type="button"
          class="px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
          :class="activeTab === 'graph' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'"
          @click="activeTab = 'graph'; animatePointers()"
        >
          分支与合并动画
        </button>
        <button
          type="button"
          class="px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
          :class="activeTab === 'conflict' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'"
          @click="activeTab = 'conflict'"
        >
          冲突解决演练
        </button>
      </div>
      <button
        v-if="activeTab === 'graph'"
        type="button"
        class="text-xs px-2.5 py-1 rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
        @click="resetGraph"
      >
        重置
      </button>
    </div>

    <!-- Tab 1: DAG 分支与合并 -->
    <div v-show="activeTab === 'graph'">
      <div ref="stageRef" class="overflow-x-auto rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/60">
        <svg viewBox="0 0 660 250" class="w-full min-w-[560px] h-[230px] block">
          <!-- 连线 -->
          <path
            v-for="edge in edges"
            :key="edge.id"
            :data-edge="edge.id"
            :d="edge.d"
            fill="none"
            :stroke="edge.color"
            stroke-width="2.5"
            stroke-linecap="round"
            opacity="0.85"
          />

          <!-- 提交节点 -->
          <g
            v-for="node in commits"
            :key="node.id"
            :data-node="node.id"
            :transform="`translate(${node.x}, ${node.y})`"
          >
            <circle
              r="18"
              :fill="node.branch === 'main' ? '#10b981' : '#0ea5e9'"
              fill-opacity="0.16"
              :stroke="node.branch === 'main' ? '#10b981' : '#0ea5e9'"
              stroke-width="2.5"
            />
            <text
              text-anchor="middle"
              dominant-baseline="central"
              class="text-[11px] font-mono font-semibold fill-neutral-800 dark:fill-neutral-100"
            >
              {{ node.label }}
            </text>
          </g>

          <!-- HEAD 指针 -->
          <g data-pointer="head" transform="translate(155, 54)">
            <rect x="-26" y="-12" width="52" height="20" rx="5" fill="#f59e0b" />
            <text text-anchor="middle" y="2" class="text-[10px] font-mono font-bold fill-neutral-950">
              HEAD
            </text>
            <path d="M 0 8 L 0 22" stroke="#f59e0b" stroke-width="2" />
          </g>

          <!-- main 指针 -->
          <g data-pointer="main" transform="translate(155, 134)">
            <rect x="-24" y="-6" width="48" height="20" rx="5" fill="#10b981" />
            <text text-anchor="middle" y="8" class="text-[10px] font-mono font-bold fill-white">
              main
            </text>
          </g>

          <!-- feature 指针 -->
          <g v-if="featureNode" data-pointer="feature" :transform="`translate(${featureNode.x}, ${featureNode.y + 34})`">
            <rect x="-30" y="-6" width="60" height="20" rx="5" fill="#0ea5e9" />
            <text text-anchor="middle" y="8" class="text-[10px] font-mono font-bold fill-white">
              feature
            </text>
          </g>
        </svg>
      </div>

      <div class="flex flex-wrap gap-2 mt-3">
        <button
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 transition-colors cursor-pointer"
          @click="createOrSwitchBranch"
        >
          {{ featureIdx === null ? '新建 feature 分支' : `切换到 ${currentBranch === 'main' ? 'feature' : 'main'}` }}
        </button>
        <button
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors cursor-pointer"
          @click="addCommit"
        >
          新建 Commit ({{ currentBranch }})
        </button>
        <button
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-colors cursor-pointer"
          @click="mergeFastForward"
        >
          Fast-Forward 合并
        </button>
        <button
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition-colors cursor-pointer"
          @click="mergeNoFF"
        >
          Merge Commit (--no-ff)
        </button>
      </div>

      <div class="mt-3 rounded-lg bg-neutral-900 text-neutral-100 dark:bg-neutral-950 px-3.5 py-2.5 text-xs">
        <div class="font-mono text-emerald-400">
          $ {{ lastCommand }}
        </div>
        <div class="text-neutral-300 mt-1">
          {{ statusNote }}
        </div>
      </div>
    </div>

    <!-- Tab 2: 冲突解决演练 -->
    <div v-show="activeTab === 'conflict'">
      <p class="text-xs text-neutral-600 dark:text-neutral-400 mb-3">
        假设 <code>main</code> 和 <code>feature</code> 都修改了 <code>config.ts</code> 的同一行，合并时 Git 会停下来请你决定保留哪一版：
      </p>

      <div v-if="conflictChoice === 'none'" class="rounded-lg border border-rose-300/60 dark:border-rose-800/60 overflow-hidden font-mono text-xs">
        <div class="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 px-3 py-1.5">
          &lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD (当前分支 main)
        </div>
        <div class="bg-emerald-500/8 px-3 py-1.5 text-neutral-800 dark:text-neutral-100">
          const title = '我的博客'
        </div>
        <div class="bg-neutral-200/70 dark:bg-neutral-800 px-3 py-0.5 text-neutral-500">
          =======
        </div>
        <div class="bg-sky-500/8 px-3 py-1.5 text-neutral-800 dark:text-neutral-100">
          const title = '技术与生活'
        </div>
        <div class="bg-sky-500/15 text-sky-800 dark:text-sky-300 px-3 py-1.5">
          &gt;&gt;&gt;&gt;&gt;&gt;&gt; feature (传入分支)
        </div>
      </div>

      <div v-else class="rounded-lg border border-emerald-400/60 dark:border-emerald-700/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 font-mono text-xs text-emerald-900 dark:text-emerald-200">
        <div class="text-[11px] font-sans font-semibold mb-1 text-emerald-700 dark:text-emerald-400">
          已解决冲突（记得执行 git add &amp;&amp; git commit 完成合并）
        </div>
        {{ resolvedCode }}
      </div>

      <div class="flex flex-wrap gap-2 mt-3">
        <button
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 cursor-pointer"
          @click="conflictChoice = 'current'"
        >
          保留当前 (main)
        </button>
        <button
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 cursor-pointer"
          @click="conflictChoice = 'incoming'"
        >
          保留传入 (feature)
        </button>
        <button
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 cursor-pointer"
          @click="conflictChoice = 'both'"
        >
          手动融合两版
        </button>
        <button
          v-if="conflictChoice !== 'none'"
          type="button"
          class="px-3 py-1.5 rounded-md text-xs border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
          @click="conflictChoice = 'none'"
        >
          重新演练
        </button>
      </div>
    </div>
  </div>
</template>
