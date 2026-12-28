<script setup lang="ts">
const routes = useRouter().getRoutes()
const tagCounts = new Map<string, number>()

routes.forEach((route) => {
  const tags: string[] | undefined = route.meta.frontmatter?.tags
  if (!Array.isArray(tags))
    return
  tags.forEach((tag) => {
    tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
  })
})

const sortedTags = Array.from(tagCounts.entries())
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
</script>

<template>
  <ul mt-4 flex="~ wrap gap-2" text="sm">
    <li v-for="[tag, count], i in sortedTags" :key="tag" slide-enter :style="`--enter-stage: ${i};--enter-step: 60ms;`">
      <RouterLink rounded-full transition-colors hover:bg-gray-2 dark:hover:bg-gray-7 border-1 py-1 px-2.5 flex="~ items-center gap-1" :to="`/tag/${encodeURIComponent(tag)}`">
        <i i-ri-hashtag />
        <span>{{ tag }}</span>
        <span text="xs neutral-400">{{ count }}</span>
      </RouterLink>
    </li>
  </ul>
</template>
