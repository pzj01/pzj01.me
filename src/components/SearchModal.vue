<script setup lang="ts">
import { compareDesc } from 'date-fns'

const open = defineModel<boolean>({ default: false })
const router = useRouter()
const query = ref('')
const activeIndex = ref(0)
const inputRef = ref<HTMLInputElement>()

interface SearchItem {
  path: string
  title: string
  description: string
  tags: string[]
  date: string | Date
  section: string
}

const allPosts = computed<SearchItem[]>(() =>
  router.getRoutes()
    .filter(r => r.meta.frontmatter?.date && /^\/(?:blog|notes|six)\//.test(r.path))
    .map(r => ({
      path: r.path,
      title: String(r.meta.frontmatter?.title || ''),
      description: String(r.meta.frontmatter?.description || ''),
      tags: Array.isArray(r.meta.frontmatter?.tags) ? r.meta.frontmatter.tags : [],
      date: r.meta.frontmatter!.date as string | Date,
      section: r.path.split('/')[1] || '',
    }))
    .sort((a, b) => compareDesc(a.date, b.date)),
)

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q)
    return allPosts.value.slice(0, 10)

  return allPosts.value.filter(item =>
    item.title.toLowerCase().includes(q)
    || item.description.toLowerCase().includes(q)
    || item.tags.some(t => t.toLowerCase().includes(q))
    || item.section.toLowerCase().includes(q),
  )
})

watch(query, () => {
  activeIndex.value = 0
})

watch(open, async (val) => {
  if (val) {
    query.value = ''
    activeIndex.value = 0
    document.body.style.overflow = 'hidden'
    await nextTick()
    inputRef.value?.focus()
  }
  else {
    document.body.style.overflow = ''
  }
})

function close() {
  open.value = false
}

function select(path: string) {
  close()
  router.push(path)
}

function onKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value = !open.value
    return
  }

  if (!open.value)
    return

  if (e.key === 'Escape') {
    close()
  }
  else if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (results.value.length)
      activeIndex.value = (activeIndex.value + 1) % results.value.length
  }
  else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (results.value.length)
      activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  }
  else if (e.key === 'Enter' && results.value[activeIndex.value]) {
    e.preventDefault()
    select(results.value[activeIndex.value].path)
  }
}

onMounted(() => {
  useEventListener(window, 'keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="search-fade">
      <div
        v-if="open"
        role="dialog"
        aria-modal="true"
        aria-label="站内搜索"
        fixed inset-0 z-50
        bg="black/40"
        backdrop-blur-sm
        flex="~ items-start justify-center"
        pt="12vh"
        px-4
        @click.self="close"
      >
        <div
          w-full max-w-xl
          rounded-xl
          overflow-hidden
          shadow-2xl
          border="1 neutral-200 dark:neutral-800"
          bg="white dark:neutral-950"
          text="neutral-900 dark:neutral-100"
        >
          <div flex="~ items-center gap-2" px-4 py-3 border="b neutral-200 dark:neutral-800">
            <i i-ri-search-line text-neutral-400 shrink-0 />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              placeholder="搜索文章标题、简介或标签..."
              w-full
              bg-transparent
              outline-none
              text-sm
            >
            <button
              type="button"
              text="xs neutral-400 hover:neutral-700 dark:hover:neutral-200"
              px-1.5 py-0.5
              rounded
              border="1 neutral-200 dark:neutral-700"
              @click="close"
            >
              Esc
            </button>
          </div>

          <ul max-h="60vh" overflow-y-auto p-2 space-y-1>
            <li v-if="!results.length" py-8 text="center sm neutral-400">
              没有找到匹配的文章
            </li>
            <li
              v-for="(item, idx) in results"
              :key="item.path"
              rounded-lg
              px-3 py-2.5
              cursor-pointer
              transition-colors
              :class="idx === activeIndex ? 'bg-neutral-100 dark:bg-neutral-800' : 'hover:bg-neutral-50 dark:hover:bg-neutral-900'"
              @mouseenter="activeIndex = idx"
              @click="select(item.path)"
            >
              <div flex="~ items-center justify-between gap-2">
                <span text-sm font-medium truncate>{{ item.title }}</span>
                <span text="xs neutral-400" shrink-0 uppercase>{{ item.section }}</span>
              </div>
              <p v-if="item.description" text="xs neutral-500 dark:neutral-400" truncate mt-0.5>
                {{ item.description }}
              </p>
              <div v-if="item.tags.length" flex="~ wrap gap-1" mt-1>
                <span
                  v-for="tag in item.tags"
                  :key="tag"
                  text="11px neutral-400"
                >
                  #{{ tag }}
                </span>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.search-fade-enter-active,
.search-fade-leave-active {
  transition: opacity 150ms ease;
}

.search-fade-enter-from,
.search-fade-leave-to {
  opacity: 0;
}
</style>
