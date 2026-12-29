<script setup lang="ts">
import type { Frontmatter } from 'unplugin-vue-markdown/types'
import type { Component } from 'vue'
import type { Post } from '../types'
import { useHead } from '@unhead/vue'
import '~/styles/prose.css'
import '~/styles/shiki.css'
import '~/styles/rich.css'

const { frontmatter } = defineProps<{
  frontmatter?: Frontmatter & Partial<Post>
}>()

const isPost = computed(() => !!frontmatter?.date)
const router = useRouter()
const route = useRoute()
const isPhotos = computed(() => frontmatter?.layout === 'photos')
const toast = useToast()

if (typeof window !== 'undefined') {
  const { audio } = useAudio()
  audio.src = frontmatter?.music ? `/audio/${frontmatter.music}` : ''
}

const pageTitle = computed(() => frontmatter?.title || 'pzj\'s personal website')
const pageDescription = computed(() => frontmatter?.description || 'pzj\'s personal website, a place to share my thoughts and projects.')

useHead({
  title: pageTitle,
  titleTemplate: `%s${route.path === '/' ? '' : ' | Peng Zhao jun'}`,
  meta: [
    { name: 'description', content: pageDescription },
    { property: 'og:title', content: pageTitle },
    { property: 'og:description', content: pageDescription },
    { property: 'og:type', content: () => isPost.value ? 'article' : 'website' },
    { name: 'twitter:card', content: 'summary' },
    { name: 'twitter:title', content: pageTitle },
    { name: 'twitter:description', content: pageDescription },
  ],
})

const postTags = computed<string[]>(() => {
  const tags = frontmatter?.tags
  if (Array.isArray(tags))
    return tags
  if (typeof tags === 'string' && tags)
    return [tags]
  return []
})

const section = computed(() => {
  return route.path.split('/')[1]
})

const siblings = computed(() => {
  if (!isPost.value || !section.value)
    return { prev: null, next: null }

  const list = router.getRoutes()
    .filter(r => r.meta.frontmatter?.date && r.path.startsWith(section.value))
    .map(r => ({
      path: r.path,
      title: String(r.meta.frontmatter?.title || ''),
      date: new Date(r.meta.frontmatter!.date as string | Date).getTime(),
    }))
    .filter(item => !Number.isNaN(item.date))
    .sort((a, b) => b.date - a.date)

  const index = list.findIndex(item => item.path === route.path)
  if (index === -1)
    return { prev: null, next: null }

  return {
    prev: list[index + 1] || null,
    next: list[index - 1] || null,
  }
})

function back() {
  router.replace(router.currentRoute.value.matched[0]?.path || '/')
}

let ArtComponent: Component

if (typeof window !== 'undefined') {
  const pageMap: Record<string, () => Promise<{ default: Component }>> = {
    archive: () => import('./art/BlackHoleArt.vue'),
    tags: () => import('./art/MetaballsArt.vue'),
    notes: () => import('./art/AuroraArt.vue'),
    use: () => import('./art/InkFluidArt.vue'),
    blog: () => import('./art/GridArt.vue'),
    photos: () => import('./art/NeuralCellArt.vue'),
  }
  ArtComponent = defineAsyncComponent(pageMap[section.value] || (() => import('./art/PointArt.vue')))
}

onMounted(() => {
  const btns = document.querySelectorAll('.copy-button')
  btns.forEach((btn) => {
    useEventListener(btn, 'click', async () => {
      const text = btn.getAttribute('data-clipboard-text') || ''
      try {
        await navigator.clipboard.writeText(text)
        toast.success({
          title: '已复制',
          message: '代码已复制到剪贴板',
        })
      }
      catch {
        toast.error({
          title: '复制失败',
          message: '无法访问剪贴板',
        })
      }
    })
  })
})
</script>

<template>
  <ClientOnly v-if="!isPost && ArtComponent">
    <component :is="ArtComponent" />
  </ClientOnly>
  <div p-4 font-sans>
    <article :class="!isPhotos && 'mx-auto md:w-3/4 lg:w-1/2'">
      <h1 v-if="!isPhotos" font-display text="3xl lg:4xl pretty" font-bold>
        {{ frontmatter?.title }}
      </h1>
      <i mt-4 text-sm text-neutral-500>{{ frontmatter?.description }}</i>
      <div v-if="isPost" my-2 flex="~ wrap items-center gap-x-3 gap-y-1" text-sm>
        <DateFormat :date="frontmatter!.date!" />
        <span v-if="frontmatter?.duration" flex="~ items-center gap-1" text-neutral-400>
          <i i-ri-time-line />
          {{ frontmatter.duration }}
        </span>
        <div v-if="postTags.length" flex="~ wrap items-center gap-1.5">
          <RouterLink
            v-for="tag in postTags"
            :key="tag"
            :to="`/tag/${encodeURIComponent(tag)}`"
            class="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
            px-2 py-0.5 rounded-full border="1 neutral-300 dark:neutral-700"
            transition-colors
          >
            # {{ tag }}
          </RouterLink>
        </div>
      </div>
      <slot />
      <div v-if="isPost && (siblings.prev || siblings.next)" mt-10 pt-4 border="t neutral-200 dark:neutral-800" flex="~ col sm:row justify-between gap-3" text-sm>
        <RouterLink
          v-if="siblings.prev"
          :to="siblings.prev.path"
          class="text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
          flex="~ items-center gap-1"
          transition-colors
        >
          <i i-ri-arrow-left-s-line shrink-0 />
          <span truncate>{{ siblings.prev.title }}</span>
        </RouterLink>
        <span v-else />
        <RouterLink
          v-if="siblings.next"
          :to="siblings.next.path"
          class="text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
          flex="~ items-center gap-1 justify-end"
          transition-colors
        >
          <span truncate>{{ siblings.next.title }}</span>
          <i i-ri-arrow-right-s-line shrink-0 />
        </RouterLink>
      </div>
      <div v-if="isPost" transition-colors mt-4 pl-2>
        <span hover:underline text="neutral-500 dark:text-neutral-400" font-input cursor-pointer @click="back">~ cd ../</span>
      </div>
      <div v-if="isPost" mt-48>
        <h2 mb-4 text-lg font-bold>
          Comment / 留言区
        </h2>
        <Suspense>
          <div space-y-8>
            <CommentForm />
            <Comments />
          </div>

          <template #fallback>
            <div>加载中...</div>
          </template>
        </Suspense>
      </div>
    </article>
    <BackToTop />
  </div>
</template>
