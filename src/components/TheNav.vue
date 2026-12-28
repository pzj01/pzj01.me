<script setup lang="ts">
const { audio, playing, buffered } = useAudio()
const showSearch = ref(false)

onMounted(() => {
  if (!buffered.value.length)
    return
  audio.autoplay = true
  audio.loop = true
  playing.value = true
})
</script>

<template>
  <nav p-2 sm:p-4 h-16 sm:h-20 flex="~ justify-between md:justify-end">
    <RouterLink md:(fixed left-4) to="/" aria-label="返回首页" title="首页">
      <Logo />
    </RouterLink>
    <span font-mono flex="~ gap-2 sm:gap-4 items-center">
      <HeaderLink to="/blog" icon="i-ri-blogger-line">Blog</HeaderLink>
      <HeaderLink to="/archive" icon="i-ri-archive-line">Archive</HeaderLink>
      <HeaderLink to="/tags" icon="i-ri-price-tag-3-line">Tags</HeaderLink>
      <HeaderLink to="/use" icon="i-ri-tools-line">Use</HeaderLink>
      <!-- <HeaderLink to="/six" icon="https://api.iconify.design/ph:number-six-bold.svg?color=%23cfcfcf">六年之约</HeaderLink> -->
      <HeaderLink to="/notes" icon="i-ri-sticky-note-2-line">Notes</HeaderLink>
      <button
        type="button"
        lg:text-lg
        link
        i-ri-search-line
        aria-label="搜索文章"
        title="搜索文章 (Ctrl/Cmd + K)"
        @click="showSearch = true"
      />
      <RouterLink to="/photos" i-ri-image-line lg:text-lg link aria-label="照片墙" title="照片墙" />
      <a hidden md:block lg:text-lg link href="/feed.xml" i-ri-rss-line target="_blank" rel="noopener" aria-label="RSS 订阅" title="RSS 订阅" />
      <button
        v-show="buffered.length"
        type="button"
        lg:block
        lg:text-lg
        :class="playing ? 'i-ri-pause-circle-line' : 'i-ri-play-circle-line'"
        :aria-label="playing ? '暂停背景音乐' : '播放背景音乐'"
        :title="playing ? '暂停背景音乐' : '播放背景音乐'"
        @click="playing = !playing"
      />
      <a lg:text-lg link href="https://github.com/pzj01" i-ri-github-fill target="_blank" rel="noopener" aria-label="GitHub" title="GitHub" />
      <button
        type="button"
        lg:text-lg
        link
        cursor-pointer
        i-ri-moon-line
        dark:i-ri-sun-line
        aria-label="切换深色模式"
        title="切换深色模式"
        @click="toggleDark"
      />
    </span>
    <SearchModal v-model="showSearch" />
  </nav>
</template>
