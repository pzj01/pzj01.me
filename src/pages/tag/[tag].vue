<script setup lang="ts">
import { compareDesc } from 'date-fns'

const route = useRoute()
const tag = computed(() => {
  const raw = route.params.tag
  return decodeURIComponent(Array.isArray(raw) ? raw[0] : raw || '')
})
const routes = computed(() =>
  useRouter().getRoutes().filter((r) => {
    const date = r.meta.frontmatter?.date
    const tags: string[] = Array.isArray(r.meta.frontmatter?.tags) ? r.meta.frontmatter.tags : []
    return Boolean(date) && tags.includes(tag.value)
  }).sort((a, b) => compareDesc(a.meta.frontmatter!.date, b.meta.frontmatter!.date)),
)
</script>

<template>
  <WrapperPost>
    <div>
      <h1 font-bold text-xl flex="~ items-center">
        <i i-ri-hashtag />
        {{ tag }}
      </h1>
      <hr my-4>
      <ul space-y-4 slide-enter-content>
        <li v-for="{ path, meta: { frontmatter } } of routes" :key="path">
          <Post
            :path="path"
            :title="frontmatter?.title"
            :date="frontmatter?.date"
            :duration="frontmatter?.duration"
          />
        </li>
      </ul>
    </div>
  </WrapperPost>
</template>
